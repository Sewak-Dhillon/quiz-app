"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { LogOut, Loader2 } from "lucide-react"
import { signOut } from "@/lib/auth-actions"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"

interface LogoutButtonProps {
  variant?: "default" | "outline" | "ghost"
  size?: "default" | "sm" | "lg" | "icon"
  showIcon?: boolean
  showConfirmDialog?: boolean
  className?: string
}

export function LogoutButton({
  variant = "outline",
  size = "default",
  showIcon = true,
  showConfirmDialog = true,
  className = "",
}: LogoutButtonProps) {
  const [isLoading, setIsLoading] = useState(false)

  const handleSignOut = async () => {
    try {
      setIsLoading(true)
      await signOut()
    } catch (error) {
      console.error("Logout error:", error)
      setIsLoading(false)
    }
  }

  const LogoutButtonContent = (
    <Button
      variant={variant}
      size={size}
      disabled={isLoading}
      className={`${variant === "ghost" ? "text-red-600 hover:text-red-700 hover:bg-red-50" : ""} ${className}`}
      onClick={showConfirmDialog ? undefined : handleSignOut}
    >
      {isLoading ? (
        <Loader2 className={`${showIcon && size !== "icon" ? "mr-2" : ""} h-4 w-4 animate-spin`} />
      ) : (
        showIcon && <LogOut className={`${size !== "icon" ? "mr-2" : ""} h-4 w-4`} />
      )}
      {size !== "icon" && (isLoading ? "Signing out..." : "Sign Out")}
    </Button>
  )

  if (!showConfirmDialog) {
    return LogoutButtonContent
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{LogoutButtonContent}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign Out</AlertDialogTitle>
          <AlertDialogDescription>
            Are you sure you want to sign out? You'll need to sign in again to access your dashboard.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleSignOut} disabled={isLoading} className="bg-red-600 hover:bg-red-700">
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing out...
              </>
            ) : (
              <>
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </>
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
