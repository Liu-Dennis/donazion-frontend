"use client"
import { fetchAuthSession } from "aws-amplify/auth"
import { useEffect, useState } from "react"
import { Button, Col, Form, Row } from "react-bootstrap"
import Table from "react-bootstrap/Table"
// import { Container } from "react-bootstrap"

// const ListDCAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListDC`
const ListCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCat`
const addCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgAddCat`
const removeCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCat`

interface OrgCategory {
  cat_name: string
  cat_id: number
  cat_qty: number
}

export default function CatDisplay() {
  const [category, setCategory] = useState<OrgCategory[]>([])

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

  const handleDelete = (id: number) => {
    const deleteCat = async () => {
      try {
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if (!idToken) throw new Error("No ID token in session.")

        const res = await fetch(removeCatAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: idToken,
          },
          body: JSON.stringify({ cat_id: id }),
        })
        if (!res.ok) throw new Error("Unable to fetch content.")

        const body = await res.json()
        setCategory((prev) =>
          prev.filter((item) => item.cat_id !== body.deleted),
        )
      } catch (error) {
        console.log(error)
      }
    }
    deleteCat()
  }

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    try {
      const { tokens } = await fetchAuthSession()
      const formData = new FormData(e.target)
      const entry = formData.get("category-name-input")
      e.target.querySelector("input")!.value = ""
      const idToken = tokens?.idToken?.toString()
      if (!idToken) throw new Error("No ID token in session.")

      const res = await fetch(addCatAPI, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: idToken,
        },
        body: JSON.stringify({ cat_name: entry }),
      })

      console.log(category)

      const body = await res.json()
      const newCategory = body.addCategory
      newCategory.cat_qty = 0

      if (res.ok) {
        console.log(newCategory)
        setCategory((prev) => [...prev, newCategory])
      }
    } catch (error) {
      console.log(error)
    }
  }

  const list = category.map((item: OrgCategory) => (
    <tr key={item.cat_id}>
      <td>{item.cat_id}</td>
      <td>{item.cat_name}</td>
      <td>{item.cat_qty}</td>
      <td>
        <Button
          onClick={() => handleDelete(item.cat_id)}
          variant="danger"
          size="sm"
        >
          Delete
        </Button>
      </td>
    </tr>
  ))

  return (
    <>
      <Form onSubmit={handleSubmit}>
        <Row>
          <Col>
            <Form.Control
              className="mb-2"
              name="category-name-input"
              placeholder="Category Name"
              required
            />
          </Col>
          <Col xs="auto">
            <Button type="submit">Add</Button>
          </Col>
        </Row>
      </Form>

      <Table striped bordered hover size="sm">
        <thead>
          <tr>
            <th>ID #</th>
            <th>Name</th>
            <th>Category Item Count</th>
            <th>Controls</th>
          </tr>
        </thead>
        <tbody>{list}</tbody>
      </Table>
    </>
  )
}
