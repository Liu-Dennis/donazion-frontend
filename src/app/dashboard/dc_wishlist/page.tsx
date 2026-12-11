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
const pullNonWishlistedItemsAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/pullNonWishlistedItems`

interface wishlistItem {
    item_name: string
    item_id: number
}

interface item {
  item_name: string
}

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
    const [items, setData2] = useState<item[]>([])
    const [itemName, setName] = useState("")

    const pullNames = async () => {
      try {
        const {tokens} = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        const accessToken = tokens?.accessToken?.toString()

        if(!idToken) throw new Error("No ID token in session")         
        if (!accessToken) throw new Error("No token in session")
      
        const dc_id = tokens?.idToken?.payload.sub as string
        const res = await fetch(pullNonWishlistedItemsAPI, {
          method: "POST",
          headers: {
            Authorization: idToken,
          },
          body: JSON.stringify({
            "dc_id" : dc_id
          })
        })
        if (!res.ok) throw new Error("Failed to fetch Wishlist")
        const body = await res.json()
        setData2(body.items)
      } catch (error) {
        console.log(error)
      }
    }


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
        pullNames()
      }
      fetchData()
    }, [])

    const addItem = (item_name: string) => {
      const adder = async () => {
        try{
          const { tokens } = await fetchAuthSession()
          const idToken = tokens?.idToken?.toString()
          const accessToken = tokens?.accessToken?.toString()

          if(!idToken) throw new Error("No ID token in session")        
        
          if (!accessToken) throw new Error("No token in session")

          const dc_id = tokens?.idToken?.payload.sub as string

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
          await res.json()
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
        <select name="item_name" id="item_select" value={itemName} onChange={(e) => setName(e.target.value)}>
          <option value="">Select an Item</option>
            {items && (items.map((c) => (
              <option key={c.item_name} value={c.item_name}>{c.item_name}</option>
        )))}</select>
        <button disabled={!itemName} onClick={() => addItem(itemName)}>Add</button>
        <p>Note: Wishlist items are not stored in the inventory, they are just a list of items you wish to have</p>
      </div>
    )
}