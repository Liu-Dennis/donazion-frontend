"use client"
import { fetchAuthSession } from "aws-amplify/auth"
import { useEffect, useState } from "react"
import { Button, Col, Modal, Row } from "react-bootstrap"
import Table from "react-bootstrap/Table"
import Form from "react-bootstrap/Form"
import Papa from "papaparse" //for Upload
import type { ChangeEvent } from "react" //used by Upload

const ListCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCat`
const ListCatItemsAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCatItems`
const uploadItemsAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgUploadCatItem`
type Entry = {
  category: string
  name: string
  highLimit: number
  lowLimit: number
}
const blank = { category: "", name: "", highLimit: "", lowLimit: "" }

interface OrgCategoryItem {
  item_id: number
  item_name: string
  item_lowlimit: number
  item_highlimit: number
}

interface OrgCategory {
  cat_name: string
  cat_id: number
}

export default function CatItemsDisplay() {
  const [category, setCategory] = useState<OrgCategory[]>([])
  const [categoryItems, setCategoryItems] = useState<OrgCategoryItem[]>([])
  const [selected, setSelected] = useState<number | undefined>(undefined)
  const [showUpload, setShowUpload] = useState<boolean>(false)

  useEffect(() => {
    const fetchCat = async () => {
      try {
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if (!idToken) throw new Error("No ID token in session.")

        const res = await fetch(ListCatAPI, {
          method: "GET",
          headers: {
            Authorization: idToken,
          },
        })
        if (!res.ok) throw new Error("Unable to fetch content.")

        const body = await res.json()
        setCategory(body.donationCenters)
      } catch (error) {
        console.log(error)
      }
    }
    fetchCat()
  }, [])

  useEffect(() => {
    const fetchCatItems = async () => {
      try {
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if (!idToken) throw new Error("No ID token in session.")

        const res = await fetch(ListCatItemsAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: idToken,
          },
          body: JSON.stringify({
            cat_id: selected,
          }),
        })
        if (!res.ok) throw new Error("Unable to fetch content.")

        const body = await res.json()
        setCategoryItems(body.categoryItems)
      } catch (error) {
        console.log(error)
      }
    }

    if (selected) {
      fetchCatItems()
    }
  }, [selected])

  const handleChange = (value: number) => {
    setSelected(value)
  }

  //JW Code
  const [entries, setEntries] = useState<Entry[]>([])
  const [message, setMessage] = useState("")

  function handleCsv(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    Papa.parse<string[]>(file, {
      header: false, // rows come back as arrays: [category, name, low, high]
      skipEmptyLines: true,
      complete: (parsed) => {
        if (parsed.errors.length > 0) {
          setMessage("Could not read CSV: " + parsed.errors[0].message)
          return
        }

        const [, ...dataRows] = parsed.data // drop the header row

        const rows: Entry[] = []
        const errors: string[] = []

        dataRows.forEach((row, i) => {
          const line = i + 2 // line number in the file, counting the header
          const category = row[0]?.trim()
          const name = row[1]?.trim()
          const lowRaw = row[2]?.trim()
          const highRaw = row[3]?.trim()
          const lowLimit = Number(lowRaw)
          const highLimit = Number(highRaw)

          if (!category || !name) {
            errors.push(`Line ${line}: Missing category or name.`)
          } else if (
            !lowRaw ||
            !highRaw ||
            isNaN(lowLimit) ||
            isNaN(highLimit) ||
            lowLimit < 0 ||
            highLimit < 0
          ) {
            errors.push(`Line ${line}: Invalid price values.`)
          } else if (lowLimit > highLimit) {
            errors.push(
              `Line ${line}: Low price cannot be greater than high price.`,
            )
          } else {
            rows.push({ category, name, lowLimit, highLimit })
          }
        })

        if (errors.length > 0) {
          setMessage("Errors in CSV:\n" + errors.join("\n"))
          return
        }

        setEntries((prev) => [...prev, ...rows])
        setMessage(
          `Added ${rows.length} items from CSV. Click Upload to save them.`,
        )
      },
    })

    e.target.value = "" // lets the same file be chosen again after fixing it
  }

  async function upload() {
    if (entries.length === 0) {
      setMessage("Load a CSV file first.")
      return
    }
    try {
      const { tokens } = await fetchAuthSession()
      const res = await fetch(uploadItemsAPI, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: tokens?.idToken?.toString() ?? "",
        },
        body: JSON.stringify({ items: entries }),
      })
      const body = await res.json()

      if (res.ok) {
        setEntries([])
        setMessage("Uploaded")
      } else {
        setMessage(body.error)
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : String(e))
    }
  } // end JW code

  const catItemList = categoryItems.map((item: OrgCategoryItem) => (
    <tr key={item.item_id}>
      <td>{item.item_id}</td>
      <td>{item.item_name}</td>
      <td>{item.item_lowlimit}</td>
      <td>{item.item_highlimit}</td>
      <td>
        <Button
          onClick={() => console.log("Delete!")}
          variant="danger"
          size="sm"
        >
          Delete
        </Button>
        <Button size="sm">Placeholder</Button>
      </td>
    </tr>
  ))

  const uploadModal = (
    <Modal
      show={showUpload}
      onHide={() => setShowUpload(false)}
      centered
      scrollable
    >
      <Modal.Header closeButton>
        <Modal.Title>Upload Category Items</Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <Form.Control
          type="file"
          accept=".csv"
          onChange={handleCsv}
          className="mb-2"
        />
        <ul>
          {entries.map((e, i) => (
            <li key={i}>
              {e.category}, {e.name}, high {e.highLimit}, low {e.lowLimit}
            </li>
          ))}
        </ul>
        <p>{message}</p>
      </Modal.Body>

      <Modal.Footer>
        <Button
          variant="outline-secondary"
          onClick={() => {
            setEntries([])
            setMessage("")
          }}
        >
          Clear
        </Button>
        <Button onClick={upload}>Upload</Button>
      </Modal.Footer>
    </Modal>
  )

  return (
    <>
      <Row>
        <Col>
          <CategoryForm handleChange={handleChange} category={category} />
        </Col>
        <Col xs="auto">
          <Button onClick={() => setShowUpload(true)} className="mb-2">
            Upload Category Items
          </Button>
        </Col>
      </Row>
      {selected ? (
        <>
          <Table striped bordered hover size="sm">
            <thead>
              <tr>
                <th>ID #</th>
                <th>Name</th>
                <th>Low Price Floor</th>
                <th>High Price Limit</th>
                <th>Controls</th>
              </tr>
            </thead>
            <tbody>{catItemList}</tbody>
          </Table>
          {catItemList.length === 0 && "There are no items in this category"}
        </>
      ) : (
        "Select a category to view items"
      )}
      {uploadModal}
    </>
  )
}

function CategoryForm({
  handleChange,
  category,
}: {
  handleChange: (value: number) => void
  category: OrgCategory[]
}) {
  return (
    <Form.Select
      onChange={(e) => handleChange(Number(e.target.value))}
      defaultValue=""
      className="mb-2"
    >
      <option value="" disabled>
        Select a category...
      </option>
      {category.map((item) => (
        <option key={item.cat_id} value={item.cat_id}>
          {item.cat_name}
        </option>
      ))}
    </Form.Select>
  )
}
