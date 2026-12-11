"use client"
import { fetchAuthSession } from "aws-amplify/auth"
import { useCallback, useEffect, useState } from "react"
import { Button, Col, Row, Modal } from "react-bootstrap"
import Table from "react-bootstrap/Table"
import Form from "react-bootstrap/Form"
import Papa from "papaparse" //for Upload
import type { ChangeEvent } from "react" //used by Upload
import { ListCatAPI, ListCatItemsAPI, uploadItemsAPI, EditCatItemsAPI, removeCatItemAPI } from "./shared"
import { refresh } from "next/cache"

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

  /**
   * Variables for Edit Category item
   */
  const [show, setShow] = useState<number | undefined>(undefined)
  const handleClose = () => setShow(undefined)
  const handleShow = (id: number) => setShow(id)

  const [newName, setNewName] = useState("")
  const [newHigh, setNewHigh] = useState("")
  const [newLow, setNewLow] = useState("")

  const editingItem = categoryItems.find(
    (item: OrgCategoryItem) => item.item_id === show,
  )


  /**
   * API calls for Display Category Items
  */
  const apiGet = async (url: string) => {
    const { tokens } = await fetchAuthSession()
    const idToken = tokens?.idToken?.toString()
    if (!idToken) throw new Error("No ID token in session.")

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: idToken,
      },
    })

    if (!res.ok) throw new Error("Unable to fetch content.")

    return await res.json()
  }

  const fetchCategory = useCallback(async () => {
    try {
      const res = await apiGet(ListCatAPI)
      setCategory(res.donationCenters)
    } catch (error) {
      console.log(error)
    }
  }, [])

  const fetchCategoryItems = useCallback(async () => {
    if (!selected) return

    try {
      const res = await apiGet(`${ListCatItemsAPI}?cat_id=${selected}`)
      setCategoryItems(res.categoryItems)
    } catch (error) {
      console.log(error)
    }
  }, [selected])

  useEffect(() => {
    // eslint-disable-next-line
    fetchCategory()
  }, [fetchCategory])

  useEffect(() => {
    // eslint-disable-next-line
    fetchCategoryItems()
  }, [selected, fetchCategoryItems])

  const refresh = () => {
    fetchCategory()
    fetchCategoryItems()
  }

  const handleChange = (value: number) => {
    setSelected(value)
  }

  /**
   * API call for Remove Category Item
  */
  const removeItem = (item_id: number) => {
    const snipe = async () => {
      try {
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if (!idToken) throw new Error("No ID token in session.")

        const req = await fetch(removeCatItemAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: idToken,
          },
          body: JSON.stringify({
            item_id: item_id,
          }),
        })

        if (!req.ok) {
          throw new Error("Deletion failed")
        }
        const ret = await req.json()

        setCategoryItems((prev) =>
          prev.filter((item) => item.item_id !== ret.item_id),
        )
      } catch (error) {
        console.log(error)
      }
    }
    snipe()
  }

  /**
   * Helper Function for Edit Cateogry Item
   * theoretically should never be called if editing item is null but should probably ceck for that anyway
   */
  async function handleSubmit() {
    console.log("submitting: " + editingItem?.item_name)

    if (!editingItem) {
      console.log("editing item is undefined " + editingItem)
      return
    }

    const editCatItem = async () => {
      try {
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if (idToken == null) throw new Error("No ID token in session.")

        const nName = newName || editingItem?.item_name
        const nHigh = newHigh !== "" ? Number(newHigh) : editingItem?.item_highlimit
        const nLow = newLow !== "" ? Number(newLow) : editingItem?.item_lowlimit

        const newItemToEdit: OrgCategoryItem = {
          item_id: editingItem.item_id,
          item_name: nName,
          item_highlimit: nHigh,
          item_lowlimit: nLow,
        }

        const res = await fetch(EditCatItemsAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: idToken,
          },
          body: JSON.stringify(newItemToEdit),
        })

        if (!res.ok) {
          throw new Error("Unable to fetch content.")
        }
        //Automatically updates the table by calling the function to refresh the list
      } catch (error) {
        console.log(error)
      }
    }
    await editCatItem()
    refresh()
    handleClose()
  }

  //JW Code
  /**
   * Helper function to handle reading a CSV file when uploading mass category items
  */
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

  /**
   * API Call for Upload Category Items
  */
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
    refresh()
    setShowUpload(false)
  }


  //This variable stores the HTML formatting for the display page
  const catItemList = categoryItems.map((item: OrgCategoryItem) => (
    <tr key={item.item_id}>
      <td>{item.item_id}</td>
      <td>{item.item_name}</td>
      <td>{item.item_lowlimit}</td>
      <td>{item.item_highlimit}</td>
      <td>
        <Button
          size="sm"
          className="ms-2"
          variant="danger"
          onClick={() => removeItem(item.item_id)}
        >
          Remove
        </Button>
        <Button
          className="ms-2"
          size="sm"
          onClick={() => handleShow(item.item_id)}
        >
          Edit Item
        </Button>
      </td>
    </tr>
  ))


  //popup for uploading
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

  const editModal = (
      <Modal 
        show={show !== undefined} 
        onHide={handleClose}
      >
            <Modal.Header closeButton>
              <Modal.Title>Edit {editingItem?.item_name}</Modal.Title>
            </Modal.Header>
            <Modal.Body>
              <p>Please Fill in ALL of the inputs</p>
              <p>New Name: </p>
              <input
                id="newName"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={editingItem?.item_name}
              ></input>
              <br />
              <p>New Price Floor: </p>
              <input
                id="newLow"
                type="number"
                value={newLow}
                onChange={(e) => setNewLow(e.target.value)}
                placeholder={editingItem?.item_lowlimit.toString()}
              ></input>
              <br />
              <p>New Price Ceiling: </p>
              <input
                id="newHigh"
                type="number"
                value={newHigh}
                onChange={(e) => setNewHigh(e.target.value)}
                placeholder={editingItem?.item_highlimit.toString()}
              ></input>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={handleClose}>
                Close
              </Button>
              <Button variant="submit" onClick={handleSubmit}>
                Submit Changes
              </Button>
            </Modal.Footer>
          </Modal>
    )

  return (
    <>
      <Row>
        <Col>
          <CategoryForm handleChange={handleChange} category={category}/>
        </Col>
        <Col xs="auto">
          <Button onClick={() => setShowUpload(true)} className="mb-2">
            Upload Category Items
          </Button>
        </Col>
        <Col xs="auto">
          <Button disabled={!selected} onClick={() => refresh}>
            Refresh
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
          {editModal}
          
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
    <>
      <Form.Select
        onChange={(e) => handleChange(Number(e.target.value))} onClick={() => refresh()}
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
    </>
  )
}
