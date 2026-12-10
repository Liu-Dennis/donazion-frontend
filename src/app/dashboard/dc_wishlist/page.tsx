"use client"
import type { ChangeEvent } from "react"
import { useAuthenticator } from "@aws-amplify/ui-react"
import { redirect, useRouter } from "next/navigation"
import { fetchAuthSession } from 'aws-amplify/auth'
import { useState, useEffect, use } from "react"
import Link from 'next/link'

const showWishlistAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/showWishlist`
const addWishlistAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/addWishlistItem`
const removeWishlistAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/removeWishlistItem`

//const [message, setMessage] = useState()


interface wishlistItem {
    item_name: string
    item_id: number
}

type dashboard = {
  array: wishlistItem[]
}

const blank = { name: ""}

export default function Wishlist() {
    const router = useRouter()

    const refresh = () => {
      showWishlist()
    }

    const {authStatus, user} = useAuthenticator((context) => [
        context.authStatus,
        context.user
    ])

    if (authStatus === "unauthenticated") {
      redirect("/login?return=dashboard")
    }

    const [data, setData] = useState<wishlistItem[]> ([])
    const [error, setError] = useState<string | null>(null)


    const showWishlist = async () => {
      try{
        const {tokens} = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        const accessToken = tokens?.accessToken?.toString()

        if(!idToken) throw new Error("No ID token in session")         
        if (!accessToken) throw new Error("No token in session")
      
        const dc_id = tokens?.idToken?.payload.sub as string
        const res = await fetch(showWishlistAPI, {
          method: "POST",
          headers: {
            //Authorization: idToken,
          },
          body: JSON.stringify({
            "dc_id" : dc_id
          })
        })

        if (!res.ok) throw new Error("Failed to fetch Wishlist")
        const body = await res.json()
        setData(body.wishlistItems)
      } catch (error){
        console.log(error)
      }
    }

    useEffect(() =>{
      const fetchData = async() => {
        showWishlist()
      }
      fetchData()
    }, [])

    const addItem = () => {
      const adder = async () => {
        try{
          const { tokens } = await fetchAuthSession()
          const idToken = tokens?.idToken?.toString()
          const accessToken = tokens?.accessToken?.toString()

          if(!idToken) throw new Error("No ID token in session")        
        
          if (!accessToken) throw new Error("No token in session")
      
          //john gets dc_id (very important)
          const dc_id = tokens?.idToken?.payload.sub as string

          const name = document.getElementById("item_name") as HTMLInputElement
          const item_name = String(name.value)

          const res = await fetch(addWishlistAPI, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": idToken},
            body: JSON.stringify({
              "dc_id" : dc_id,
              "item_name" : item_name
            })
          })

          const body = await res.json()

          if(res.ok){
            //setMessage("Item added!")
          } else {
            //setMessage(body.error)
          }
        } catch (error){
          console.log(error)
        }
        refresh()
      }
      adder()
    }

    const rmItem = (item_id: number) => {
      const rmv = async () => {
        try{
          const { tokens } = await fetchAuthSession()
          const idToken = tokens?.idToken?.toString()
          const accessToken = tokens?.accessToken?.toString()

          if(!idToken) throw new Error("No ID token in session")        
        
          if (!accessToken) throw new Error("No token in session")
      
          //john gets dc_id (very important)
          const dc_id = tokens?.idToken?.payload.sub as string

          const res = await fetch(removeWishlistAPI, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Authorization": idToken},
            body: JSON.stringify({
              "dc_id" : dc_id,
              "item_id" : item_id
            })
          })
          if (!res.ok) {
            throw new Error("Deletion Failed")
          }
          const ret = await res.json()

          setData((prev) => 
            prev.filter((wishlistItem) => wishlistItem.item_id != ret.item_id),
          )

        } catch (error){
          console.log(error)
        }
        refresh()
      }
      rmv()
    }

    return(
      <div>
      <li><Link href="/dashboard">back to dashboard</Link></li>
      <li><Link href="/dashboard/dc_listinventory">show my inventory</Link></li>
      <Link href="/logout">Sign out</Link>
        {data && (
        <ul>
          {data.map((c) => (
          <li key={c.item_id}>
            Name: {c.item_name}, Id: {c.item_id}
            <button type="button" onClick={() => rmItem(c.item_id)}>Remove</button>
          </li>
          ))}
        </ul>
        )}
        <h2>Add item to wishlist</h2>
        <input placeholder="Item name" id="item_name"/>
        <button onClick={() => addItem()}>Add to Wishlist</button>
        <p>Note: Wishlist items are not stored in the inventory, they are just a list of items you wish to have</p>
      </div>
    )
}