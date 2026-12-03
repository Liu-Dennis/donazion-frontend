"use client"

import { useAuthenticator } from "@aws-amplify/ui-react"
import { redirect, useRouter } from "next/navigation"
import { fetchAuthSession } from 'aws-amplify/auth'
import { useState, useEffect } from "react"
import React from 'react'
import { Box, Item, Model } from './box'

type donationCenterInfo = {
    name: string;
    streetAddress: string;
    city: string;
    state: string
    zipcode: number;
    latitude: number;
    longitude: number;
}

const listdonocenter = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/donorListDonationCenter`
const searchWishlist = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/donorSearchWishlist`

export default function donorDashboard() {
    const[model, setBox] = React.useState(new Model())
    const[redraw, setRedraw] = React.useState(0)

    //Data for the generic list donation centers
    const [dcdata, setData] = useState<donationCenterInfo[] | null>(null)
    const [dcerror, setError] = useState<string | null>(null)

    //Data for searching for donation centers with wishlist
    const [wldata, setWLData] = useState<donationCenterInfo[] | null>(null)
    const [wlerror, setWLError] = useState<string | null>(null)

    const [displayCount, setDisplayCount] = useState(25)
    const [currentOffset, setCurrentOffset] = useState(0)

    const [swapWishlistList, setSwapWishlistList] = useState(true)

    const createBox = (dcName?: string) => {
        let donationcenter_id
        if(dcName === undefined){
            donationcenter_id = document.getElementById("donationcenter_id") as HTMLInputElement
            donationcenter_id = donationcenter_id.value
            console.log(donationcenter_id)
        } else {
            donationcenter_id = dcName
            console.log(donationcenter_id)
        }
        
        model.boxes.push(new Box(model.incBid(), donationcenter_id))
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

    const addItem = (box: Box, boxIndex: number) => {
        const idInput = document.getElementById(`iid-${boxIndex}`) as HTMLInputElement
        const valInput = document.getElementById(`value-${boxIndex}`) as HTMLInputElement

        const id = Number(idInput.value)
        const val = Number(valInput.value)
        if (idInput.value === "" || valInput.value === "" || Number.isNaN(id) || Number.isNaN(val)) {
            return false
        }
        (box.item ??= []).push(new Item(box.incUid(), id, val))
        idInput.value = ""
        valInput.value = ""
        setRedraw(redraw + 1)
        return true
    }

    const sendBox = (box: Box, boxIndex: number) => {
        return true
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
        setSwapWishlistList(false)
    }
    function searchListSwap(){
        setSwapWishlistList(true)
    }

    async function searchByWishlist() {
        const searchItemName = document.getElementById("searchitem_name") as HTMLInputElement
        console.log("Searching: " + searchItemName)

        try {
            const res = await fetch(searchWishlist, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({itemName: searchItemName.value})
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
        <div>
            
            {(!swapWishlistList) &&
            <div>
                <button  onClick={searchListSwap}>Display a list of Donation Centers</button>
                <p>Search for Donation Centers on what they have wishlisted</p>
                <input placeholder="Provide Item Name" id = "searchitem_name" type="string"></input>
                <button onClick={searchByWishlist}>Search</button>
            </div>}
            {(!swapWishlistList && wldata != null) && 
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
                    <p>No results to display</p>
                    }
                    </tbody>
                </table>
                </div>
            }
            {(swapWishlistList/*Should be displayed even if dcdata is null, so is seperate query*/) &&
            <div>
                <button  onClick={searchWishlistSwap}>Search by Wishlist items Instead</button>
            </div>}
            {(swapWishlistList && dcdata != null) && 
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
            <div>
                <p>Or enter a valid Donation Center Name</p>
                <input id = "donationcenter_id" type="string" placeholder="Donation Center Name"></input>
                <button className="button" onClick= {() => createBox()}>Create Box</button>
                <br></br>
                <ul>
                    {model.boxes.map((box, boxIndex) => (
                    <li key={box.box_id ?? boxIndex}>
                        Box: {boxIndex + 1} Sending to Donation Center: {box.dc_id} &nbsp;
                        <button onClick ={() => removeBox(model, box.box_id)}> Remove? </button>
                    <ul>
                        {box.item?.map((item) => (
                    <li key={item.uid}>
                        Item: {item.item_id} Value: ${item.item_value} &nbsp; 
                        <button onClick={() => removeItem(box, item.uid)}> Remove? </button>
                    </li>
                    ))}
                    <input id={`iid-${boxIndex}`} type="text" placeholder="Item ID" />
                    <input id={`value-${boxIndex}`} type="text" placeholder="Item Value" />
                    <button onClick={() => addItem(box, boxIndex)}> Add Item </button>
                    <br></br>
                    <button onClick={() => sendBox(box, boxIndex)}> Send Box to Donation Center </button>
                </ul>
            </li>
            ))}
            </ul>
            </div>
        </div>
    )
}