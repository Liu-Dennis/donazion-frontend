"use client"

import { useAuthenticator } from "@aws-amplify/ui-react"
import { redirect, useRouter } from "next/navigation"
import { fetchAuthSession } from 'aws-amplify/auth'
import { useState, useEffect, use } from "react"
import React from 'react'
import { Box, Item, Model } from './box'
import dynamic from 'next/dynamic'

type donationCenterInfo = {
    name: string;
    streetAddress: string;
    city: string;
    state: string
    zipcode: number;
    latitude: number;
    longitude: number;
}

interface item {
    item_name: string
    item_id: number
}

interface dc {
    dc_name: string
}

const pullDCNameAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/pullDCName`
const pullItemNameAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/pullItemName`
const listdonocenter = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/donorListDonationCenter`
const searchWishlist = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/donorSearchWishlist`
const donate = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/donate`

/**-------------------------------------------------------
     * Mapping Helper functions
    */  

    const Map = dynamic(() => import('./map'), {
        ssr: false,
        loading:() => <p>loading map...</p>
    })

export default function donorDashboard() {

    const[model, setBox] = React.useState(new Model())
    const[redraw, setRedraw] = React.useState(0)

    const [nameData, setData2] = useState<item[]>([])
    const [selectedItem, setSelectItem] = useState<item | null>(null)

    const [dcData, setData3] = useState<dc[]>([])
    const [dc_name, setName] = useState("")

    const [itemName, setItemName] = useState("")

    //Data for the generic list donation centers
    const [dcdata, setData] = useState<donationCenterInfo[] | null>(null)
    const [dcerror, setError] = useState<string | null>(null)

    //Data for searching for donation centers with wishlist
    const [wldata, setWLData] = useState<donationCenterInfo[] | null>(null)
    const [wlerror, setWLError] = useState<string | null>(null)

    const [displayCount, setDisplayCount] = useState(25)
    const [currentOffset, setCurrentOffset] = useState(0)

    const [swapWishlistList, setSwapWishlistList] = useState(0)

    const [sendError, setSendError] = useState<string | null>(null)
    const [receipt, setReceipt] = useState<{
        message: string
        total: number
        notDonated: { itemId: number; reason: string }[]
        pdfUrl: string | null
    } | null>(null)

    const createBox = (dcName: string) => {
        model.boxes.push(new Box(model.incBid(), dcName))
        setRedraw(redraw+1)
        //testing note, aa and ab are basically the only oens that are populated right now
        return 1;
    }

    const removeBox = (model: Model, boxIndex: number) => {
        const x = model.removeBox(boxIndex)
        setRedraw(redraw+1)
        return x
    }

    const removeItem = (box: Box, item_id: number) => {
        const x = box.removeItem(item_id)
        setRedraw(redraw+1)
        return x
    }

    const addItem = (box: Box, boxIndex: number, selectedItem: item) => {
        const valInput = document.getElementById(`value-${boxIndex}`) as HTMLInputElement
        const val = Number(valInput.value)
        if (valInput.value === "" || Number.isNaN(val) || val < 1 || selectedItem.item_id < 0 || selectedItem.item_name === null) {
            return false
        }
        (box.item ??= []).push(new Item(box.incUid(), selectedItem.item_id, val, selectedItem.item_name))
        valInput.value = ""
        setRedraw(redraw + 1)
        return true
    }

    const sendBox = async (box: Box, boxIndex: number) => {
        if (!box.item || box.item.length === 0) {
            setError("Add at least one item before sending")
            return false
        }

        try {
            const res = await fetch(donate, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    destination: box.dc_id,
                    items: box.item.map((it) => ({
                        itemId: it.item_id,
                        value: it.item_value,
                    })),
                }),
            })

            const body = await res.json()

            if (!res.ok) {
                throw new Error(body.error ?? `API Error ${res.status}`)
            }
            let pdfUrl: string | null = null
            // success: open the receipt, then remove the box
            if (body.pdf_link) {
                const b64 = body.pdf_link.split(",")[1]
                const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
                pdfUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }))
            }
            setSendError(null)
            setReceipt({
                message: body.message,
                total: body.total_Value,
                notDonated: body.not_Donated ?? [],
                pdfUrl,
            })         
            removeBox(model, box.box_id)
            return true
        } catch (error) {
            setError(error instanceof Error ? error.message : String(error))
            return false
        }
    }


    /*--------------------------------------
        Helper Functions for List DonationCenters Use case 
    */
    async function getDonationCenterInfo(){
        try {
            const res = await fetch(listdonocenter, {
                method: "POST",
              headers: {
                "Content-Type": "application/json"
              },
              body: JSON.stringify( {offset: currentOffset, displayCount} )
            })

            const body = await res.json()

            if(res.status == 400){
                throw new Error(body.error ?? "Invalid Response")
            }

            if(!res.ok){
                throw new Error(`API Error ${res.status}: ${JSON.stringify(body)}`)
            }

            setData(body.dcInfo as donationCenterInfo[])
        } catch (error) {
            setError(error instanceof Error ? error.message : String(error))
        }
    }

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

    useEffect(() => {
        getDonationCenterInfo()
    }, [currentOffset, displayCount])


    /*------------------------------------------
        Helper functions for searching for donation centers by wishlist
    */
    function searchWishlistSwap(){
        setSwapWishlistList(0)
    }
    function searchListSwap(){
        setSwapWishlistList(1)
    }
    function searchMapSwap(){
        setSwapWishlistList(2)
    }

    const pullNames = () => {
        const names = async () => {
            try {
                const res = await fetch(pullItemNameAPI)
                const body = await res.json()
                setData2(body.items ?? [])
                return true
            } catch (error) {
                console.log(error)
                return false
            }
        }
        names()
    }

    const pullDCs = () => {
        const dcs = async () => {
            try {
                const res = await fetch(pullDCNameAPI)
                const body = await res.json()
                setData3(body.dcs ?? [])
                return true
            } catch (error) {
                console.log(error)
                return false
            }
        }
        dcs()
    }

    useEffect(() =>{
      const fetchData = async() => {
        pullNames()
        pullDCs()
      }
      fetchData()
    }, [])

    async function searchByWishlist( itemName: string) {
        if (itemName === "`~<>/.$#!")
            return false
        console.log("Searching: " + itemName)

        try {
            const res = await fetch(searchWishlist, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({itemName: itemName})
            })

            const body = await res.json()

            if(res.status == 400){
                throw new Error(body.error ?? "Invalid Response")
            }

            if(!res.ok){
                throw new Error (`API Error ${res.status}: ${JSON.stringify(body)}`)
            }
            setWLData(body.dcInfo as donationCenterInfo[])
        } catch (error){
            setWLError(error instanceof Error ? error.message : String(error))
        }
    }

    


    return (
        <div className = "row" style={{}}>
        <div>
            <div className = "column" style={{float: 'left', width: '50%',}}>
            <p>
            <button  onClick={searchListSwap}>List Donation Centers</button>
            <button  onClick={searchWishlistSwap}>Search Wishlists</button>
            <button  onClick={searchMapSwap}>Map Donation Centers</button>
            </p>
            {(swapWishlistList == 0) &&
            <div>
                <p>Search for Donation Centers on what they have wishlisted</p>
                <select name="item_name" id="item_select" value={itemName} onChange={(e) => setItemName(e.target.value)}>
                <option value="">Select an Item</option>
                        {nameData && (nameData.map((c) => (
                            <option key={c.item_id} value={c.item_name}>{c.item_name}</option>
                        )))}</select>
                <button disabled={!itemName} onClick={() => searchByWishlist(itemName)}>Search</button>
            </div>}
            {(swapWishlistList == 0 && wldata != null) && 
            <div>
                <table>
                    <thead>
                        <tr>
                            <th>Index</th>
                            <th>Name</th>
                            <th>Street Address</th>
                            <th>City</th>
                            <th>State</th>
                            <th>Zipcode</th>
                            <th>Latitude</th>
                            <th>Longitude</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {
                        wldata.map((item, index) => (
                            <tr key = {index}>
                                <td>{index+1}</td>
                                <td>{item.name}</td>
                                <td>{item.streetAddress}</td>
                                <td>{item.city}</td>
                                <td>{item.state}</td>
                                <td>{item.zipcode}</td>
                                <td>{item.latitude}</td>
                                <td>{item.longitude}</td>
                                <td><button className="button" onClick= {() => createBox(item.name)}>Create Box</button></td>
                            </tr>
                        ))
                    }
                    {(!swapWishlistList &&  (((wldata )== null) || (wldata.length == 0))) && 
                    <tr>
                        <td>No results to display</td>
                    </tr>
                    }
                    </tbody>
                </table>
                </div>
            }
            {(swapWishlistList == 1 && dcdata != null) && 
            <div>
                <h2>Select a Donation Center</h2>
                <p>Currently Displaying: {displayCount} results, starting at item {currentOffset+1}</p>
                {dcerror && <p style = {{color: "red"}}>Error: {dcerror}</p>}
                {(dcdata == null|| dcdata.length == 0 ) && 
                    <div>
                        <p>The current offset and display count settings mean you are not getting any results, press below to reset them</p>
                        <button onClick={resetPagination}>Reset</button>
                    </div>
                }
                <table>
                    <thead>
                        <tr>
                            <th>Index</th>
                            <th>Name</th>
                            <th>Street Address</th>
                            <th>City</th>
                            <th>State</th>
                            <th>Zipcode</th>
                            <th>Latitude</th>
                            <th>Longitude</th>
                            <th></th>
                        </tr>
                    </thead>
                    <tbody>
                        {
                        dcdata.map((item, index) => (
                            <tr key = {index}>
                                <td>{index+1}</td>
                                <td>{item.name}</td>
                                <td>{item.streetAddress}</td>
                                <td>{item.city}</td>
                                <td>{item.state}</td>
                                <td>{item.zipcode}</td>
                                <td>{item.latitude}</td>
                                <td>{item.longitude}</td>
                                <td><button className="button" onClick= {() => createBox(item.name)}>Create Box</button></td>
                            </tr>
                        ))
                     }
                    </tbody>
                </table>
                <p><button onClick={decreasePagination}>Prev. Page</button>
                <button onClick={increasePagination}>Next Page</button></p>    
            </div>
            }
            {(swapWishlistList == 2) &&
                <Map onCreateBox={createBox}/>
            }
            <div>
                <br></br>
                <p>Or select a valid Donation Center</p>
                <select name="dc_name" id="dc_name" value={dc_name} onChange={(e) => setName(e.target.value)}>
                    <option value="~">Select an Donation Center</option>
                    {dcData && (dcData.map((c) => (
                        <option key={c.dc_name} value={c.dc_name}>{c.dc_name}</option>
                    )))}
                </select>
                <button disabled={!dc_name}className="button" onClick= {() => createBox(dc_name)}>Create Box</button>
                <br></br>
                <ul>
                    {model.boxes.map((box, boxIndex) => (
                    <li key={box.box_id ?? boxIndex}>
                        Box: {boxIndex + 1} Sending to Donation Center: {box.dc_id} &nbsp;
                        <button onClick ={() => removeBox(model, box.box_id)}> Remove? </button>
                    <ul>
                        {box.item?.map((item) => (
                    <li key={item.uid}>
                        Item: {item.name} Value: ${item.item_value} &nbsp; 
                        <button onClick={() => removeItem(box, item.uid)}> Remove? </button>
                    </li>
                    ))}
                    <select 
                    name="item_name" 
                    id="item_select" 
                    value={selectedItem ? JSON.stringify(selectedItem): ""} 
                    onChange={(e) => setSelectItem(e.target.value ? (JSON.parse(e.target.value) as item) : null)}>
                        <option value="">Select an Item</option>
                        {nameData && (nameData.map((c) => (
                            <option key={c.item_id} value={JSON.stringify(c)}>{c.item_name}</option>
                        )))}</select>
                    <input id={`value-${boxIndex}`} type="text" placeholder="Item Value" />
                    <button disabled={!selectedItem} onClick={() => addItem(box, boxIndex, selectedItem!)}> Add Item </button>
                    <br></br>
                    <button onClick={() => sendBox(box, boxIndex)}> Send Box to Donation Center </button>
                </ul>
            </li>
            ))}
            </ul>
            </div>
            </div>
            <div className = "column" style={{float: 'left', width: '50%',}}>
            {sendError && <p style={{ color: "red" }}>Error: {sendError}</p>}

            {receipt && (
                <div>
                    {receipt.pdfUrl
                        ? <a href={receipt.pdfUrl} download="receipt.pdf">Download receipt (PDF)</a>
                        : <p>The receipt PDF could not be generated.</p>}
                </div>
            )}

            {(dcdata != null) &&
                <div>
                    {/* existing donation center table */}
                </div>
            }

            {/* existing "Or enter a valid Donation Center Name" section and box list */}
            </div>

            
        </div>
        </div>
    )
}