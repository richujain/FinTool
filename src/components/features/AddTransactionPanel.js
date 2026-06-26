import React, { useState } from "react"
import { useAppContext } from "../../context/AppContext"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetClose } from "../ui/sheet"
import { Button } from "../ui/button"
import { Input } from "../ui/input"
import { Label } from "../ui/label"
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "../ui/select"
import { Calendar } from "lucide-react"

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

  const selectedCategory = categories.find((c) => c.id === categoryId)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetClose onOpenChange={onOpenChange} />
        <SheetHeader className="mb-6">
          <SheetTitle className="text-2xl font-bold">New Transaction</SheetTitle>
          <SheetDescription>
            Add a new income or expense.
          </SheetDescription>
        </SheetHeader>
        
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* iOS Settings Style Group */}
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 dark:bg-slate-900/50 dark:ring-slate-800">
            
            {/* Amount Row */}
            <div className="flex items-center border-b border-slate-200 px-4 py-1 dark:border-slate-800">
              <Label htmlFor="amount" className="w-28 flex-shrink-0">Amount</Label>
              <div className="flex w-full items-center">
                <span className="text-slate-400">$</span>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="px-2 font-medium text-lg"
                />
              </div>
            </div>

            {/* Date Row */}
            <div className="flex items-center border-b border-slate-200 px-4 py-1 dark:border-slate-800">
              <Label htmlFor="date" className="w-28 flex-shrink-0">Date</Label>
              <div className="relative flex w-full items-center">
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="px-2"
                />
                <Calendar className="pointer-events-none absolute right-2 h-4 w-4 text-slate-400" />
              </div>
            </div>

            {/* Category Row */}
            <div className="flex items-center border-b border-slate-200 px-4 py-1 dark:border-slate-800">
              <Label htmlFor="category" className="w-28 flex-shrink-0">Category</Label>
              <Select value={categoryId} onValueChange={setCategoryId}>
                <SelectTrigger className="px-2">
                  <SelectValue placeholder="Select a category" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => {
                    const IconComponent = cat.icon ? require('lucide-react')[cat.icon] : require('lucide-react').Box;
                    return (
                      <SelectItem key={cat.id} value={cat.id}>
                        <span className="flex items-center gap-2">
                          <span className="w-5 h-5 flex items-center justify-center text-slate-600 dark:text-slate-300">
                            {IconComponent && <IconComponent size={16} />}
                          </span>
                          <span>{cat.name}</span>
                          <span className="text-xs text-slate-400 ml-1">({cat.type})</span>
                        </span>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>

            {/* Description Row */}
            <div className="flex items-center px-4 py-1">
              <Label htmlFor="description" className="w-28 flex-shrink-0">Note</Label>
              <Input
                id="description"
                type="text"
                placeholder="e.g. Groceries"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="px-2"
              />
            </div>
          </div>

          <div className="pt-4">
            <Button type="submit" className="w-full rounded-xl py-6 text-base font-semibold shadow-md">
              Save Transaction
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  )
}
