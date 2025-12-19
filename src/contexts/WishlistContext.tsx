'use client'

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { API_URL } from '@/config/api'

interface WishlistItem {
  id: string
  productId: string
  name: string
  price: number
  originalPrice?: number
  imageUrl: string
  category: string
  inStock: boolean
  stockQuantity: number
  rating?: number
  reviews?: number
  addedAt: string
}

interface WishlistContextType {
  items: WishlistItem[]
  itemCount: number
  isLoading: boolean
  isInWishlist: (productId: string) => boolean
  addToWishlist: (productId: string) => Promise<boolean>
  removeFromWishlist: (productId: string) => Promise<boolean>
  toggleWishlist: (productId: string) => Promise<boolean>
  clearWishlist: () => Promise<void>
  refreshWishlist: () => Promise<void>
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined)

export function WishlistProvider({ children }: { children: React.ReactNode }) {
  const { user, token } = useAuth()
  const [items, setItems] = useState<WishlistItem[]>([])
  const [itemCount, setItemCount] = useState(0)
  const [isLoading, setIsLoading] = useState(false)

  const fetchWishlist = useCallback(async () => {
    // Only fetch if we have both user and token from AuthContext
    if (!user || !token) {
      setItems([])
      setItemCount(0)
      return
    }

    // Additional check - verify token is still in localStorage
    const storedToken = localStorage.getItem('token')
    if (!storedToken) {
      setItems([])
      setItemCount(0)
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`${API_URL}/api/wishlist`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        const data = await response.json()
        setItems(data.wishlist?.items || [])
        setItemCount(data.wishlist?.itemCount || 0)
      } else if (response.status === 401) {
        // Token expired, silently clear wishlist
        setItems([])
        setItemCount(0)
      }
    } catch (error) {
      // Silently handle errors
      setItems([])
      setItemCount(0)
    } finally {
      setIsLoading(false)
    }
  }, [user, token])

  useEffect(() => {
    fetchWishlist()
  }, [fetchWishlist])

  const isInWishlist = useCallback((productId: string): boolean => {
    return items.some(item => item.productId === productId || item.id === productId)
  }, [items])

  const addToWishlist = async (productId: string): Promise<boolean> => {
    if (!user || !token) {
      return false
    }

    try {
      const response = await fetch(`${API_URL}/api/wishlist/add`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId })
      })

      if (response.ok) {
        await fetchWishlist()
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to add to wishlist:', error)
      return false
    }
  }

  const removeFromWishlist = async (productId: string): Promise<boolean> => {
    if (!user || !token) {
      return false
    }

    try {
      const response = await fetch(`${API_URL}/api/wishlist/remove/${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        await fetchWishlist()
        return true
      }
      return false
    } catch (error) {
      console.error('Failed to remove from wishlist:', error)
      return false
    }
  }

  const toggleWishlist = async (productId: string): Promise<boolean> => {
    if (!user || !token) {
      return false
    }

    try {
      const response = await fetch(`${API_URL}/api/wishlist/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId })
      })

      if (response.ok) {
        const data = await response.json()
        await fetchWishlist()
        return data.added
      }
      return false
    } catch (error) {
      console.error('Failed to toggle wishlist:', error)
      return false
    }
  }

  const clearWishlist = async (): Promise<void> => {
    if (!user || !token) return

    try {
      const response = await fetch(`${API_URL}/api/wishlist/clear`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      })

      if (response.ok) {
        setItems([])
        setItemCount(0)
      }
    } catch (error) {
      console.error('Failed to clear wishlist:', error)
    }
  }

  const refreshWishlist = async (): Promise<void> => {
    await fetchWishlist()
  }

  return (
    <WishlistContext.Provider value={{
      items,
      itemCount,
      isLoading,
      isInWishlist,
      addToWishlist,
      removeFromWishlist,
      toggleWishlist,
      clearWishlist,
      refreshWishlist
    }}>
      {children}
    </WishlistContext.Provider>
  )
}

export function useWishlist() {
  const context = useContext(WishlistContext)
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider')
  }
  return context
}
