"use client"
import { fetchAuthSession } from "aws-amplify/auth"
import { useEffect, useState } from "react"
import { Button } from "react-bootstrap"
import Table from "react-bootstrap/Table"
// import { Container } from "react-bootstrap"

const ListDCAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListDC`
// const ListCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCat`
// const addCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgAddCat`
// const removeCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCat`

interface OrgDonationCenter {
  dc_id: string
  dc_name: string
  dc_address: string
  dc_city: string
  dc_state: string
  dc_zipcode: string
  dc_latitude: number
  dc_longitude: number
  dc_qty: number
  dc_val: number
}
export default function DCDisplay() {
  const [donationCenters, setDonationCenters] = useState<OrgDonationCenter[]>(
    [],
  )

  const [hasMore, setHasMore] = useState(false)
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 10

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if (!idToken) throw new Error("No ID token in session.")

        const res = await fetch(ListDCAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: idToken,
          },
          body: JSON.stringify({ limit: PAGE_SIZE, offset: PAGE_SIZE * page }),
        })
        if (!res.ok) throw new Error("Unable to fetch content.")

        const body = await res.json()
        setDonationCenters(body.donationCenters)
        setHasMore(body.hasMore)
      } catch (error) {
        console.log(error)
      }
    }
    fetchContent()
  }, [page])

  const list = donationCenters.map((item: OrgDonationCenter) => (
    <tr key={item.dc_id}>
      <td>{item.dc_name}</td>
      <td>{item.dc_address}</td>
      <td>{item.dc_city}</td>
      <td>{item.dc_state}</td>
      <td>{item.dc_zipcode}</td>
      <td>{item.dc_latitude}</td>
      <td>{item.dc_longitude}</td>
      <td>{item.dc_qty}</td>
      <td>${item.dc_val}</td>
    </tr>
  ))

  return (
    <>
      <Table striped bordered hover size="sm">
        <thead>
          <tr>
            <th>Name</th>
            <th>Address</th>
            <th>City</th>
            <th>State</th>
            <th>Zipcode</th>
            <th>Longitude</th>
            <th>Latitude</th>
            <th>Total items</th>
            <th>Total Value</th>
          </tr>
        </thead>
        <tbody>{list}</tbody>
      </Table>
      <Button onClick={() => setPage((prev) => prev - 1)} disabled={page <= 0}>
        Prev
      </Button>
      <Button onClick={() => setPage((prev) => prev + 1)} disabled={!hasMore}>
        Next
      </Button>
    </>
  )
}
