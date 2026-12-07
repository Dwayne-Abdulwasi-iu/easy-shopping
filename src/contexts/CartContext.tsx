'use client'

import React, { createContext, useContext, useState, useEffect } from 'react'
import { API_URL } from '@/config/api'

interface CartItem {
  id: string
  name: string
  price: number
  quantity: number
  image: string
  size?: string
  marketplace?: {
    source: 'temu' | 'aliexpress' | 'local'
    url?: string
  }
}

interface CartContextType {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'quantity'> & { quantity?: number }) => Promise<void>
  removeItem: (id: string, size?: string) => void
  updateQuantity: (id: string, quantity: number, size?: string) => void
  clearCart: () => void
  getTotalPrice: () => number
  getTotalItems: () => number
  syncCartOnLogin: () => Promise<void>
  handleLogout: () => void
}

const CartContext = createContext<CartContextType | undefined>(undefined)

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [isLoaded, setIsLoaded] = useState(false)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authChecked, setAuthChecked] = useState(false)

  // Check authentication status
  useEffect(() => {
    const token = localStorage.getItem('token')
    const user = localStorage.getItem('user')
    // Only consider authenticated if both token and user exist
    setIsAuthenticated(!!(token && user))
    setAuthChecked(true)
  }, [])

  // Load cart from localStorage or API
  useEffect(() => {
    if (!authChecked) return // Wait until auth check is complete
    
    const loadCart = async () => {
      if (isAuthenticated) {
        // Load from API for authenticated users
        try {
          const token = localStorage.getItem('token')
          if (!token) {
            loadFromLocalStorage()
            setIsLoaded(true)
            return
          }
          
          const res = await fetch(`${API_URL}/api/cart`, {
            headers: {
              'Authorization': `Bearer ${token}`
            }
          })
          
          if (res.ok) {
            const data = await res.json()
            setItems(data.items.map((item: any) => ({
              id: item.productId,
              name: item.name,
              price: item.price,
              image: item.image,
              quantity: item.quantity,
              size: item.size || undefined
            })))
          } else if (res.status === 401) {
            // Token expired or invalid, clear auth and fallback to localStorage
            localStorage.removeItem('token')
            localStorage.removeItem('user')
            setIsAuthenticated(false)
            loadFromLocalStorage()
          }
        } catch (error) {
          // Silently fallback to localStorage on error
          loadFromLocalStorage()
        }
      } else {
        // Load from localStorage for guests
        loadFromLocalStorage()
      }
      setIsLoaded(true)
    }

    const loadFromLocalStorage = () => {
      const savedCart = localStorage.getItem('cart')
      if (savedCart) {
        try {
          setItems(JSON.parse(savedCart))
        } catch (error) {
          console.error('Failed to load cart from localStorage:', error)
        }
      }
    }

    loadCart()
  }, [isAuthenticated, authChecked])

  // Save cart to localStorage for guests, or sync with API for authenticated users
  useEffect(() => {
    if (!isLoaded) return

    if (isAuthenticated) {
      // Don't auto-save to localStorage for authenticated users
      // The API is the source of truth
    } else {
      // Save to localStorage for guests
      localStorage.setItem('cart', JSON.stringify(items))
    }
  }, [items, isLoaded, isAuthenticated])

  const addItem = async (newItem: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
    const quantityToAdd = Math.max(1, Math.floor(newItem.quantity || 1))
    if (isAuthenticated) {
      // Add to API for authenticated users
      try {
        const token = localStorage.getItem('token')
        await fetch(`${API_URL}/api/cart`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            productId: newItem.id,
            quantity: quantityToAdd,
            size: newItem.size || ''
          })
        })

        // Update local state
        setItems(prev => {
          const existingItem = prev.find(item => item.id === newItem.id && (item.size || '') === (newItem.size || ''))
          if (existingItem) {
            return prev.map(item =>
              item.id === newItem.id && (item.size || '') === (newItem.size || '')
                ? { ...item, quantity: item.quantity + quantityToAdd }
                : item
            )
          }
          return [...prev, { ...newItem, quantity: quantityToAdd }]
        })
      } catch (error) {
        console.error('Failed to add item to cart API:', error)
      }
    } else {
      // Add to localStorage for guests
      setItems(prev => {
        const existingItem = prev.find(item => item.id === newItem.id && (item.size || '') === (newItem.size || ''))
        if (existingItem) {
          return prev.map(item =>
            item.id === newItem.id && (item.size || '') === (newItem.size || '')
              ? { ...item, quantity: item.quantity + quantityToAdd }
              : item
          )
        }
        return [...prev, { ...newItem, quantity: quantityToAdd }]
      })
    }
  }

  const removeItem = async (id: string, size?: string) => {
    if (isAuthenticated) {
      try {
        const token = localStorage.getItem('token')
        await fetch(`${API_URL}/api/cart/${id}?size=${encodeURIComponent(size || '')}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
      } catch (error) {
        console.error('Failed to remove item from cart API:', error)
      }
    }
    setItems(prev => prev.filter(item => item.id !== id || (item.size || '') !== (size || '')))
  }

  const updateQuantity = async (id: string, quantity: number, size?: string) => {
    if (quantity <= 0) {
      removeItem(id, size)
      return
    }

    if (isAuthenticated) {
      try {
        const token = localStorage.getItem('token')
        await fetch(`${API_URL}/api/cart/${id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ quantity, size: size || '' })
        })
      } catch (error) {
        console.error('Failed to update cart item API:', error)
      }
    }

    setItems(prev =>
      prev.map(item =>
        item.id === id && (item.size || '') === (size || '') ? { ...item, quantity } : item
      )
    )
  }

  const clearCart = async () => {
    if (isAuthenticated) {
      try {
        const token = localStorage.getItem('token')
        await fetch(`${API_URL}/api/cart`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        })
      } catch (error) {
        console.error('Failed to clear cart API:', error)
      }
    }
    setItems([])
  }

  const getTotalPrice = () => {
    return items.reduce((total, item) => total + (item.price * item.quantity), 0)
  }

  const getTotalItems = () => {
    return items.reduce((total, item) => total + item.quantity, 0)
  }

  // Sync cart when user logs in - merge localStorage cart with API cart
  const syncCartOnLogin = async () => {
    const localCart = localStorage.getItem('cart')
    if (!localCart) {
      // No local cart, just load from API
      setIsAuthenticated(true)
      return
    }

    try {
      const localItems: CartItem[] = JSON.parse(localCart)
      const token = localStorage.getItem('token')

      // Merge local cart with API cart
      for (const item of localItems) {
        await fetch(`${API_URL}/api/cart`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            productId: item.id,
            quantity: item.quantity,
            size: item.size || ''
          })
        })
      }

      // Clear localStorage cart after merging
      localStorage.removeItem('cart')

      // Reload cart from API
      const res = await fetch(`${API_URL}/api/cart`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (res.ok) {
        const data = await res.json()
        setItems(data.items.map((item: any) => ({
          id: item.productId,
          name: item.name,
          price: item.price,
          image: item.image,
          quantity: item.quantity,
          size: item.size || undefined
        })))
      }

      setIsAuthenticated(true)
    } catch (error) {
      console.error('Failed to sync cart on login:', error)
      setIsAuthenticated(true)
    }
  }

  // Handle logout - switch back to localStorage mode
  const handleLogout = () => {
    setIsAuthenticated(false)
    setItems([])
    localStorage.removeItem('cart')
  }

  return (
    <CartContext.Provider value={{
      items,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getTotalPrice,
      getTotalItems,
      syncCartOnLogin,
      handleLogout
    }}>
      {children}
    </CartContext.Provider>
  )
}

export function useCart() {
  const context = useContext(CartContext)
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider')
  }
  return context
}
