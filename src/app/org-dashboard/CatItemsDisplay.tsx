"use client"
import { fetchAuthSession } from "aws-amplify/auth"
import { useCallback, useEffect, useState } from "react"
import { Button, Col, Row, Modal } from "react-bootstrap"
import Table from "react-bootstrap/Table"
import Form from "react-bootstrap/Form"

// const ListDCAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListDC`
const ListCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCat`
const ListCatItemsAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgListCatItems`
const EditCatItemsAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/editCategoryItem`
// const addCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgAddCat`
const removeCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCat`
const removeCatItemAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCatItem`
// const removeCatAPI = `${process.env.NEXT_PUBLIC_AWS_ENDPOINT}/orgRemoveCat`

interface OrgCategoryItem {
  item_id: number
  item_name: string
  item_lowlimit: number
  item_highlimit: number
}

interface OrgCategory {
  cat_name: string
  cat_id: number
}

export default function CatItemsDisplay() {
  const [category, setCategory] = useState<OrgCategory[]>([])
  const [categoryItems, setCategoryItems] = useState<OrgCategoryItem[]>([])
  const [selected, setSelected] = useState<number | undefined>(undefined)
  const [refreshDisplay, setRefreshDisplay] = useState<number>(0)//dummy variable to refresh the list of items whenever you complete a transaction


  /**
   * Variables for Edit Category item
  */
  const [show, setShow] = useState<number | null>(null);
  const handleClose = () => setShow(null);
  const handleShow = (id: number) => setShow(id);
  
  const [newName, setNewName] = useState("")
  const [newHigh, setNewHigh] = useState("")
  const [newLow, setNewLow] = useState("")

  const editingItem = categoryItems.find(
    (item: OrgCategoryItem) => item.item_id === show
  )

  const apiGet = async (url: string) => {
    const { tokens } = await fetchAuthSession()
    const idToken = tokens?.idToken?.toString()
    if (!idToken) throw new Error("No ID token in session.")

    const res = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: idToken,
      },
    })

    if (!res.ok) throw new Error("Unable to fetch content.")

    return await res.json()
  }

  const fetchCategory = useCallback(async () => {
    try {
      const res = await apiGet(ListCatAPI)
      setCategory(res.donationCenters)
    } catch (error) {
      console.log(error)
    }
  }, [])

  const fetchCategoryItems = useCallback(async () => {
    if (!selected) return

    try {
      const res = await apiGet(`${ListCatItemsAPI}?cat_id=${selected}`)
      setCategoryItems(res.categoryItems)
    } catch (error) {
      console.log(error)
    }
  }, [selected, refreshDisplay])

  /**
   * Helper Function for Edit Cateogry Item
   * theoretically should never be called if editing item is null but should probably ceck for that anyway
  */
  async function handleSubmit() {
    console.log("submitting: " + editingItem?.item_name)
    
    if(!editingItem){
      console.log("editing item is undefined " + editingItem)
      return
    }
    const editCatItem = async () => {
      try{
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if(idToken == null) throw new Error("No ID token in session.")

        const nName = newName ||  editingItem?.item_name
        //console.log(nName)
        const nHigh = newHigh !== "" ? Number(newHigh) : editingItem?.item_highlimit
        //console.log(nHigh)
        const nLow  =  newLow !== "" ? Number(newLow) : editingItem?.item_lowlimit
        //console.log(nLow)
        
        //there is def a smarter way to do this but idc
        const newItemToEdit: OrgCategoryItem = {
          item_id: editingItem.item_id,
          item_name: nName,
          item_highlimit: nHigh,
          item_lowlimit: nLow
        }

        const res = await fetch(EditCatItemsAPI, {
          method: "POST",
          headers: {
            'Content-Type': 'application/json',
            Authorization: idToken
          },
          body: JSON.stringify(newItemToEdit)
        })

        if(!res.ok){
          throw new Error("Unable to fetch content.")
        }
        //Automatically updates the table by calling the function to refresh the list
      } catch (error){
        console.log(error)
      }
    }
    await editCatItem()
    handleClose()
    setRefreshDisplay(refreshDisplay + 1)
  }

  useEffect(() => {
    // eslint-disable-next-line
    fetchCategory()
  }, [fetchCategory])

  useEffect(() => {
    // eslint-disable-next-line
    fetchCategoryItems()
  }, [selected, fetchCategoryItems])

  const refresh = () => {
    fetchCategory()
    fetchCategoryItems()
  }

  const handleChange = (value: number) => {
    setSelected(value)
  }
    const removeItem = (item_id: number) => {
    const snipe = async () => {
      try {
        const { tokens } = await fetchAuthSession()
        const idToken = tokens?.idToken?.toString()
        if (!idToken) throw new Error("No ID token in session.")

        const req = await fetch(removeCatItemAPI, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: idToken,
          },
          body: JSON.stringify({
            item_id: item_id,
          }),
        })

        if (!req.ok) {
          throw new Error("Deletion failed")
        }
        const ret = await req.json()

        setCategoryItems((prev) =>
          prev.filter((item) => item.item_id !== ret.item_id),
        )
      } catch (error) {
        console.log(error)
      }
    }
    snipe()
  }

  const catItemList = categoryItems.map((item: OrgCategoryItem) => (
    <tr key={item.item_id}>
      <td>{item.item_id}</td>
      <td>{item.item_name}</td>
      <td>{item.item_lowlimit}</td>
      <td>{item.item_highlimit}</td>
      <td>
        <Button
          size="sm"
          variant="danger"
          onClick={() => removeItem(item.item_id)}
        >
          Remove
        </Button>
        <Button size="sm" onClick={() => handleShow(item.item_id)}>
          Edit Item
        </Button>
      </td>
    </tr>
  ))

  return (
    <>
      <Row>
        <Col>
          <CategoryForm handleChange={handleChange} category={category} />
        </Col>
        <Col xs="auto">
          <Button className="mb-2"> Upload Category Items </Button>
        </Col>
        <Col xs="auto">
          <Button disabled={!selected} onClick={() => refresh()}>
            Refresh
          </Button>
        </Col>
      </Row>
      {selected ? (
        <>
          <Table striped bordered hover size="sm">
            <thead>
              <tr>
                <th>ID #</th>
                <th>Name</th>
                <th>Low Price Floor</th>
                <th>High Price Limit</th>
                <th>Controls</th>
              </tr>
            </thead>
            <tbody>{catItemList}</tbody>
          </Table>
          {catItemList.length === 0 && "There are no items in this category"}
          <Modal show = {show !== null} onHide = {handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>Edit {editingItem?.item_name}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>Please Fill in ALL of the inputs</p>
        <p>New Name: </p><input id="newName" 
        value={newName} 
        onChange={(e) => setNewName(e.target.value)} 
        placeholder={editingItem?.item_name}></input>< br/>
        <p>New Price Floor: </p><input 
        id="newLow" 
        type="number" 
        value={newLow} 
        onChange={(e) => setNewLow(e.target.value)} placeholder={editingItem?.item_lowlimit.toString()}></input>< br/>
        <p>New Price Ceiling: </p><input 
        id="newHigh" 
        type="number" 
        value={newHigh} 
        onChange={(e) => setNewHigh(e.target.value)}
        placeholder={editingItem?.item_highlimit.toString()}></input>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={handleClose}>
          Close
        </Button>
          <Button variant="submit" onClick={handleSubmit}>
            Submit Changes
          </Button>
        </Modal.Footer>
      </Modal>
        </>
      ) : (
        "Select a category to view items"
      )}
    </>
  )
}

function CategoryForm({
  handleChange,
  category,
}: {
  handleChange: (value: number) => void
  category: OrgCategory[]
}) {
  return (
    <>
    <Form.Select
      onChange={(e) => handleChange(Number(e.target.value))}
      defaultValue=""
      className="mb-2"
    >
      <option value="" disabled>
        Select a category...
      </option>
      {category.map((item) => (
        <option key={item.cat_id} value={item.cat_id}>
          {item.cat_name}
        </option>
      ))}
    </Form.Select>
    </>
  )
}
