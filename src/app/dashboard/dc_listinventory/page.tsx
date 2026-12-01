"use client"
import { useAuthenticator } from "@aws-amplify/ui-react"
import { redirect, useRouter } from "next/navigation"
import { fetchAuthSession } from 'aws-amplify/auth'
import { useState, useEffect } from "react"
import { setConflictHandler } from "aws-amplify/in-app-messaging"
import Link from 'next/link'
import { Item } from "@/app/donor/box"

type InventoryInfo = {
    name: string;
    value: number;
    quantity: number;
    category: string;
}


const listInventoryAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/dcListInventory`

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

    let displayCount = 1;
    let [currentOffset, setCurrentOffset] = useState(0)

    const [redraw , setRedraw] = useState(0)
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
              body: JSON.stringify( {userId, offset: currentOffset, displayCount: displayCount} )
            })
    
            const body = await res.json()
    
            if(res.status == 400){
              throw new Error(body.error ?? "Invalid Authentication")
            }
    
            if(!res.ok){
              throw new Error('API Error ${res.status}: ${JSON.stringify(body)}')
            }
            setData(body.dcInventory as InventoryInfo[])
          } catch (e) {
            setError(e instanceof Error ? e.message : String(e))
          } 
        }

    
    useEffect(() =>  {
        if(authStatus !== "authenticated") return
        listInventoryCall()
      }, [authStatus]);

      function increasePagination() {
        let increment = currentOffset + displayCount
        console.log(increment)
        setCurrentOffset(increment)
        listInventoryCall()
        setRedraw(redraw + 1)
      }
      function decreasePagination() {
        let increment = currentOffset - displayCount
        if(currentOffset - displayCount < 0){
            increment = 0
        }
        setCurrentOffset(increment)
        listInventoryCall()
        setRedraw(redraw + 1)
      }
      function resetPagination(){
        displayCount = 25
        setCurrentOffset(0)
        listInventoryCall()
        setRedraw(redraw + 1)
        //console.log(displayCount + " " + currentOffset)
      }

    return (
        <div>
            
            <h1>My Inventory:</h1>
            <p>Currently Displaying: {displayCount} results, starting at item {currentOffset}</p>
            {error && <p style = {{color: "red"}}>Error: {error}</p>}
            {(data == null|| data.length == 0 ) && 
                <div>
                    <p>The current offset and display count settings mean you are not getting any results, press here to reset them</p>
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
            <li><Link href="/dashboard">Return to Dashboard</Link></li>
        </div>
    )
}