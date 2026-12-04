"use client"
import { useAuthenticator } from "@aws-amplify/ui-react"
import { redirect } from "next/navigation"
import { Container, Tabs, Tab } from "react-bootstrap"
import CatDisplay from "./CatDisplay"
import DCDisplay from "./DCDisplay"
// import { useEffect } from "react"
import CatItemsDisplay from "./CatItemsDisplay"

export default function OrgDashboard() {
  const { authStatus } = useAuthenticator((context) => [
    context.authStatus,
    context.user,
  ])

  if (authStatus === "unauthenticated") {
    redirect("/login?return=org-dashboard")
  }

  return (
    <Container>
      <h2>My Organization Dashboard</h2>
      <Tabs
        defaultActiveKey="donationCenters"
        id="dashbord-main-tabs"
        className="mb-3"
      >
        <Tab eventKey="donationCenters" title="Donation Centers">
          <DCDisplay />
        </Tab>
        <Tab eventKey="categories" title="Categories">
          <CatDisplay />
        </Tab>
        <Tab eventKey="category-items" title="Category Items">
          <CatItemsDisplay />
        </Tab>
      </Tabs>
    </Container>
  )
}
