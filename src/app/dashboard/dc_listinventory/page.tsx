"use client"
import { useAuthenticator } from "@aws-amplify/ui-react"
import { useRouter } from "next/navigation"
import { fetchAuthSession } from 'aws-amplify/auth'
import { useState, useEffect } from "react"
import Link from 'next/link'

type InventoryInfo = {
    name: string;
    value: number;
    quantity: number;
    category: string;
}


const listInventoryAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/dcListInventory`
const addWishlistAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/addWishListItem` //JW

export default function dc_listinventory() {

    const router = useRouter();

    const {authStatus, user} = useAuthenticator((context) => [
        context.authStatus,
        context.user
    ])

    useEffect(() => {
        if(authStatus === "unauthenticated") {
            router.replace("/login?return=dashboard")
        }
    }, [authStatus, router])

    const [data, setData] = useState<InventoryInfo[] | null>(null)
    const [error, setError] = useState<string | null>(null)

    const [displayCount, setDisplayCount] = useState(25)
    const [currentOffset, setCurrentOffset] = useState(0)

    const [redraw , setRedraw] = useState(0)

    //JW
    const [wishItemName, setWishItemName] = useState("")
    const [wishlistMessage, setWishlistMessage] = useState("")
    async function listInventoryCall(){
          try {
            
            const { tokens } = await fetchAuthSession()
            const idToken = tokens?.idToken?.toString()
            const accessToken = tokens?.accessToken?.toString()

            if(!idToken) throw new Error("No ID token in session")        
            if (!accessToken) throw new Error("No token in session")
    
            const userId = tokens?.idToken?.payload.sub as string

            const res = await fetch(listInventoryAPI, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": idToken},
              body: JSON.stringify( {userId, offset: currentOffset, displayCount} )
            })
    
            const body = await res.json()
    
            if(res.status == 400){
              //throw new Error(body.error ?? "Invalid Authentication - ADD WISHLIST")
                throw new Error(typeof body === "string" ? body : (body.error ?? JSON.stringify(body)))//for testing

            }
    
            if(!res.ok){
              throw new Error(`API Error ${res.status}: ${JSON.stringify(body)}`)
            }
            setData(body.dcInventory as InventoryInfo[])
          } catch (e) {
            setError(e instanceof Error ? e.message : String(e))
          } 
        }
    
    async function addWishlistCall(itemName: string){//JW
        try {
            const { tokens } = await fetchAuthSession()
            const idToken = tokens?.idToken?.toString()
            const accessToken = tokens?.accessToken?.toString()

            if(!idToken) throw new Error("No ID token in session")        
            if (!accessToken) throw new Error("No token in session")
    
            const userId = tokens?.idToken?.payload.sub as string

            const res = await fetch(addWishlistAPI, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": idToken},
              body: JSON.stringify( {userId, itemName} )
            })
            const body = await res.json()

            if(res.status == 400){
              throw new Error(body.error ?? "Invalid Authentication")
            }

            if(!res.ok){
              throw new Error(`API Error ${res.status}: ${JSON.stringify(body)}`)
            }
            setWishlistMessage(`Item ${itemName} added to wishlist`)
            setWishItemName("")

            } catch (e) {
            setWishlistMessage(e instanceof Error ? e.message : String(e))
            }
        }
        
    
    useEffect(() =>  {
        if(authStatus !== "authenticated") return
        listInventoryCall()
      }, [authStatus, currentOffset, displayCount]);



      function increasePagination() {
        setCurrentOffset(currentOffset + displayCount)
      }
      function decreasePagination() {
        let increment = currentOffset - displayCount
        if(currentOffset - displayCount < 0){
            increment = 0
            console.log("Dug too deep")
        }
        setCurrentOffset(increment)
      }

      async function resetPagination(){
        setDisplayCount(25)
        setCurrentOffset(0)
      }
      

    return (
        <div>
            
            <h1>My Inventory:</h1>
            <p>Currently Displaying: {displayCount} results, starting at item {currentOffset+1}</p>
            {error && <p style = {{color: "red"}}>Error: {error}</p>}
            {(data == null|| data.length == 0 ) && 
                <div>
                    <p>The current offset and display count settings mean you are not getting any results, press below to reset them</p>
                    <button onClick={resetPagination}>Reset</button>
                </div>
            }
        
            {data  && (
                <>
                <table>
                    <thead>
                        <tr>
                            <th>Index</th>
                            <th>Name</th>
                            <th>Category</th>
                            <th>Value</th>
                            <th>Quantity</th>
                        </tr>
                    </thead>
                    <tbody>
                        {
                        data.map((item, index) => (
                            <tr key = {index}>
                                <td>{index+1}</td>
                                <td>{item.name}</td>
                                <td>{item.category}</td>
                                <td>{item.value}</td>
                                <td>{item.quantity}</td>
                            </tr>
                        ))
                    }
                    </tbody>
                </table>
                </>
            )}
            <p><button onClick={decreasePagination}>Prev. Page</button>
            <button onClick={increasePagination}>Next Page</button></p>
            {/* add wishlsit item */}
            <h2>Add item to wishlist</h2>
            <input placeholder="Item name" value={wishItemName} onChange={(e) => setWishItemName(e.target.value)} />
            <button onClick={() => addWishlistCall(wishItemName)}>Add to Wishlist</button>
            <p>{wishlistMessage}</p>
            <p>Note: Wishlist items are not stored in the inventory, they are just a list of items you wish to have</p>
            

            <li><Link href="/dashboard">Return to Dashboard</Link></li>
        </div>
    )
}