"use client"
import { fetchAuthSession } from "aws-amplify/auth"
import { useCallback, useEffect, useState } from "react"
import { Button, Col, Row } from "react-bootstrap"
import Table from "react-bootstrap/Table"
import Form from "react-bootstrap/Form"

// const ListDCAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListDC`
const ListCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCat`
const ListCatItemsAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCatItems`
// const addCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgAddCat`
const removeCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCat`
const removeCatItemAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCatItem`
// const removeCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCat`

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

  const catItemList = categoryItems.map((item: OrgCategoryItem) => (
    <tr key={item.item_id}>
      <td>{item.item_id}</td>
      <td>{item.item_name}</td>
      <td>{item.item_lowlimit}</td>
      <td>{item.item_highlimit}</td>
      <td>
        <Button
          size="sm"
          variant="danger"
          onClick={() => removeItem(item.item_id)}
        >
          Remove
        </Button>
      </td>
    </tr>
  ))

  return (
    <>
      <Row>
        <Col>
          <CategoryForm handleChange={handleChange} category={category} />
        </Col>
        <Col xs="auto">
          <Button className="mb-2"> Upload Category Items </Button>
        </Col>
        <Col xs="auto">
          <Button disabled={!selected} onClick={() => refresh()}>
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
        </>
      ) : (
        "Select a category to view items"
      )}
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
