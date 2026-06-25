import React, { useState } from "react"
import { useAppContext } from "../../context/AppContext"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from "../ui/sheet"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { Select, SelectItem } from "../ui/select"

export default function AddTransactionPanel({ open, onOpenChange }) {
  const { categories, addTransaction } = useAppContext()

  const [amount, setAmount] = useState("")
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [categoryId, setCategoryId] = useState("")
  const [description, setDescription] = useState("")

  const handleSubmit = (e) => {
    e.preventDefault()
    
    if (!amount || !date || !categoryId || !description) {
      alert("Please fill in all fields")
      return
    }

    const transaction = {
      id: Date.now().toString(),
      amount: parseFloat(amount),
      date,
      categoryId,
      description,
    }

    addTransaction(transaction)
    
    // Reset form and close
    setAmount("")
    setDate(new Date().toISOString().split("T")[0])
    setCategoryId("")
    setDescription("")
    onOpenChange(false)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetClose onOpenChange={onOpenChange} />
        <SheetHeader>
          <SheetTitle>Add Transaction</SheetTitle>
          <SheetDescription>
            Enter the details of your transaction below.
          </SheetDescription>
        </SheetHeader>
        
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Select
              id="category"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <SelectItem value="" disabled>
                Select a category
              </SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>
                  {cat.icon} {cat.name} ({cat.type})
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Input
              id="description"
              type="text"
              placeholder="e.g. Groceries"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <Button type="submit" className="w-full">
            Save Transaction
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  )
}
