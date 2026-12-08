"use client"
import { fetchAuthSession } from "aws-amplify/auth"
import React, { useEffect, useState } from "react"
import { Button } from "react-bootstrap"
import Table from "react-bootstrap/Table"
// import { Container } from "react-bootstrap"
import Form from "react-bootstrap/Form"

// const ListDCAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListDC`
const ListCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCat`
const ListCatItemsAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCatItems`
// const addCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgAddCat`
const removeCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCat`
const removeCatItemAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCatItem`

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
  const [redraw, setRedraw] = React.useState(0)
  const [category, setCategory] = useState<OrgCategory[]>([])
  const [categoryItems, setCategoryItems] = useState<OrgCategoryItem[]>([])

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

  const handleChange = (value: number) => {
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
            cat_id: value,
          }),
        })
        if (!res.ok) throw new Error("Unable to fetch content.")

        const body = await res.json()
        setCategoryItems(body.categoryItems)
      } catch (error) {
        console.log(error)
      }
    }
    fetchCatItems()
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
      <CategoryForm handleChange={handleChange} category={category} />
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
    >
      <option value="" disabled>
        Select a category
      </option>
      {category.map((item) => (
        <option key={item.cat_id} value={item.cat_id}>
          {item.cat_name}
        </option>
      ))}
    </Form.Select>
  )
}
