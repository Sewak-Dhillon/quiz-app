"use client"

import { User, Settings, HelpCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { LogoutButton } from "./logout-button"

interface UserMenuProps {
  userRole?: string
  userEmail?: string
}

export function UserMenu({ userRole = "user", userEmail }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" className="relative bg-transparent">
          <User className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <div className="px-2 py-1.5">
          <p className="text-sm font-medium">{userRole === "admin" ? "Admin Account" : "My Account"}</p>
          {userEmail && <p className="text-xs text-gray-500 truncate">{userEmail}</p>}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled>
          <Settings className="mr-2 h-4 w-4" />
          Settings
          <span className="ml-auto text-xs text-gray-400">Soon</span>
        </DropdownMenuItem>
        <DropdownMenuItem disabled>
          <HelpCircle className="mr-2 h-4 w-4" />
          Help & Support
          <span className="ml-auto text-xs text-gray-400">Soon</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="p-1">
          <LogoutButton variant="ghost" size="sm" showConfirmDialog={true} className="w-full justify-start" />
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
