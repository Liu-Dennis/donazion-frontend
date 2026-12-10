"use client"
import type { ChangeEvent } from "react"
import { useAuthenticator } from "@aws-amplify/ui-react"
import { redirect, useRouter } from "next/navigation"
import { fetchAuthSession } from 'aws-amplify/auth'
import { useState, useEffect } from "react"
import Link from 'next/link'
import Table from "react-bootstrap/Table"
import Button from 'react-bootstrap/Button'
import Alert from 'react-bootstrap/Alert'

const showDashAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/dcShowDash`
const dcDelete = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/dcDelete`

type CategoryInfo = {
  cat_name: string;
  cat_itemCount: number;
  cat_totalValue: string;
}

type CategoryWishlists = {
  cat_wishlistCount: number
}

type DashboardData = {
  grandItems: number;
  grandValue: number;
  categoryInfo: CategoryInfo[];
  categoryWishlists: CategoryWishlists[]
}

export default function Dashboard() {
  const router = useRouter();
  //one variable decleration instead of two seperate ones
  const {authStatus, user} = useAuthenticator((context) => [
    context.authStatus,
    context.user
  ])
  
  //Establishing variables to inherit data from messages
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)



  useEffect(() => {
    if(authStatus === "unauthenticated") {
      router.replace("/login?return=dashboard")
    }
  }, [authStatus, router])


  useEffect(() =>  {
    if(authStatus !== "authenticated") return

    async function showDashbaordApi(){
      try {
        
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        const accessToken = tokens?.accessToken?.toString()
        if(!idToken) throw new Error("No ID token in session")        
        if (!accessToken) throw new Error("No token in session")

        const userId = tokens?.idToken?.payload.sub as string
        //console.log("to manually create thing with given user id:", userId)
        const res = await fetch(showDashAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": idToken},
          body: JSON.stringify( {authCode: idToken, userId} )
        })

        let body = await res.json()

        if(res.status == 400){
          throw new Error(body.error ?? "Invalid Authentication")
        }
        if(!res.ok){
          throw new Error('API Error ${res.status}: ${JSON.stringify(body)}')
        }

        //this peice of code is dedicated to adding new categories that do not have any instances, but do have wishlist items
        //I didn't want to figure out how to do it with 1 sql query, so it is like this 
        for(let i = 0; i< body.categoryWishlists.length; i++){
          let exists = body.categoryInfo.find((cat: CategoryInfo) => 
            cat.cat_name == body.categoryWishlists[i].cat_name,
          )
          if(exists == undefined){
            //console.log("category with wishlist items but not instasnces exists:" + body.categoryWishlists[i].cat_name)
            const newCat: CategoryInfo = {
              cat_name: body.categoryWishlists[i].cat_name,
              cat_itemCount: 0,
              cat_totalValue: "0"
            }
            body.categoryInfo.push(newCat) 
          }
        }
        setData(body as DashboardData)
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e))
      } 
    }
    showDashbaordApi()
  }, [authStatus]);


  //Helper function for Delete DC
  async function deleteDC(){
    const { tokens } = await fetchAuthSession()
      const idToken = tokens?.idToken?.toString()
      const accessToken = tokens?.accessToken?.toString()

      if(!idToken) throw new Error("No ID token in session")
      if(!accessToken) throw new Error("No Access token in session")

      const userId = tokens?.idToken?.payload.sub as string
      //const userId = "ac"

      const res = await fetch(dcDelete, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": idToken},
        body: JSON.stringify({
          "userId": userId
        })
      }) 
      
      const text = await res.text()
      const body = text ? JSON.parse(text) : null

      if(res.status == 400){
        throw new Error(body.error ?? "Invalid Authentication")
      }

      if(!res.ok){
        throw new Error('API Error ${res.status}: ${JSON.stringify(body)}')
      }



      return true
  }

  return (
    <div>
      <h1>Welcome {user?.signInDetails?.loginId}</h1>
      <div>
        <h2>Dashboard Information</h2>
        {error && <Alert variant='danger'>Error: {error}</Alert>}

        {data && (
          <>
            <Alert variant='light'>Grand number of items: {data.grandItems}</Alert>
            <Alert variant='light'>Grand value($): {data.grandValue}</Alert>
            <ul>
              <Table>
                <thead>
                        <tr>
                            <th>Category Name</th>
                            <th>Total Value($)</th>
                            <th># of Different Item Types</th>
                            <th># of Wishlisted Items</th>
                        </tr>
                    </thead>
                    <tbody>
                      {
                        data.categoryInfo.map((c, index) => (
                          <tr key={index}>
                            <td>{c.cat_name}</td>
                            <td>{c.cat_totalValue}</td>
                            <td>{c.cat_itemCount}</td>
                            <td>{data.categoryWishlists[index].cat_wishlistCount}</td>
                          </tr>
                        ))
                      }
                    </tbody>
              </Table>
            </ul>
          </>
        )}
      </div>
      <h2>Manage Donation Center</h2>
      <li><Button href="/dashboard/dc_listinventory">Go To My Inventory</Button></li>
      <li><Button href="/dashboard/dc_wishlist">Go To My Wishlist</Button></li>
      <li><Button href="/logout">Sign out</Button></li>

      <h2>Delete Donation Center</h2>
      <div>
        <Alert variant="danger">Do Not Delete Unless Sure: <Button onClick={() => (deleteDC)} variant="danger">DELETE</Button></Alert>
        
      </div>
    </div>
  );
}


