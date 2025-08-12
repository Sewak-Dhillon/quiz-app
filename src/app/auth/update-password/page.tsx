"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Brain, Lock, Loader2, CheckCircle, AlertCircle, Eye, EyeOff } from "lucide-react"

export default function UpdatePassword() {
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState("")
  const [sessionChecking, setSessionChecking] = useState(true)
  const router = useRouter()

  // Password strength calculation
  const calculatePasswordStrength = (password: string) => {
    let strength = 0
    if (password.length >= 8) strength += 25
    if (/[a-z]/.test(password)) strength += 25
    if (/[A-Z]/.test(password)) strength += 25
    if (/[0-9]/.test(password)) strength += 12.5
    if (/[^A-Za-z0-9]/.test(password)) strength += 12.5
    return Math.min(strength, 100)
  }

  const getPasswordStrengthLabel = (strength: number) => {
    if (strength < 25) return { label: "Very Weak", color: "bg-red-500" }
    if (strength < 50) return { label: "Weak", color: "bg-orange-500" }
    if (strength < 75) return { label: "Good", color: "bg-yellow-500" }
    return { label: "Strong", color: "bg-green-500" }
  }

  const passwordStrength = calculatePasswordStrength(newPassword)
  const strengthInfo = getPasswordStrengthLabel(passwordStrength)

  useEffect(() => {
    const checkSession = async () => {
      try {
        const { data, error } = await supabase.auth.getSession()

        if (error || !data.session) {
          setError("Invalid or expired reset link. Please request a new password reset.")
          setTimeout(() => {
            router.push("/auth/forgot")
          }, 3000)
        }
      } catch (err) {
        setError("Failed to verify reset link. Please try again.")
        setTimeout(() => {
          router.push("/auth/forgot")
        }, 3000)
      } finally {
        setSessionChecking(false)
      }
    }

    checkSession()
  }, [router])

  const validatePasswords = () => {
    if (!newPassword || !confirmPassword) {
      setError("Please fill in both password fields")
      return false
    }

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters long")
      return false
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords don't match")
      return false
    }

    if (passwordStrength < 50) {
      setError("Please choose a stronger password")
      return false
    }

    return true
  }

  const handleUpdatePassword = async () => {
    setError("")

    if (!validatePasswords()) return

    setLoading(true)

    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      })

      if (error) throw error

      setSubmitted(true)
    } catch (error: any) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !loading && !submitted) {
      handleUpdatePassword()
    }
  }

  if (sessionChecking) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-blue-600" />
          <p className="text-gray-600">Verifying reset link...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-3 rounded-full">
              <Brain className="h-8 w-8 text-white" />
            </div>
          </div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            QuizMaster
          </h1>
          <p className="text-gray-600 mt-2">Set your new password</p>
        </div>

        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl text-center">
              {submitted ? "Password Updated!" : "Set New Password"}
            </CardTitle>
            <CardDescription className="text-center">
              {submitted
                ? "Your password has been successfully updated"
                : "Choose a strong password to secure your account"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {submitted ? (
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <div className="bg-green-100 p-3 rounded-full">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </div>

                <Alert className="border-green-200 bg-green-50">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Your password has been updated successfully. You can now sign in with your new password.
                  </AlertDescription>
                </Alert>

                <Button
                  onClick={() => router.push("/auth")}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  Go to Login
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="newPassword" className="text-sm font-medium">
                    New Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="newPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your new password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="pl-10 pr-10"
                      disabled={loading}
                      autoComplete="new-password"
                      autoFocus
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                      disabled={loading}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      ) : (
                        <Eye className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                  </div>

                  {/* Password Strength Indicator */}
                  {newPassword && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs">
                        <span className="text-gray-500">Password strength:</span>
                        <span
                          className={`font-medium ${
                            passwordStrength < 25
                              ? "text-red-600"
                              : passwordStrength < 50
                                ? "text-orange-600"
                                : passwordStrength < 75
                                  ? "text-yellow-600"
                                  : "text-green-600"
                          }`}
                        >
                          {strengthInfo.label}
                        </span>
                      </div>
                      <Progress value={passwordStrength} className="h-2" />
                      <div className="text-xs text-gray-500 space-y-1">
                        <p>Password should contain:</p>
                        <ul className="list-disc list-inside space-y-0.5 ml-2">
                          <li className={newPassword.length >= 8 ? "text-green-600" : "text-gray-400"}>
                            At least 8 characters
                          </li>
                          <li className={/[a-z]/.test(newPassword) ? "text-green-600" : "text-gray-400"}>
                            Lowercase letter
                          </li>
                          <li className={/[A-Z]/.test(newPassword) ? "text-green-600" : "text-gray-400"}>
                            Uppercase letter
                          </li>
                          <li className={/[0-9]/.test(newPassword) ? "text-green-600" : "text-gray-400"}>Number</li>
                          <li className={/[^A-Za-z0-9]/.test(newPassword) ? "text-green-600" : "text-gray-400"}>
                            Special character
                          </li>
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-sm font-medium">
                    Confirm New Password
                  </Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Confirm your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="pl-10 pr-10"
                      disabled={loading}
                      autoComplete="new-password"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      disabled={loading}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      ) : (
                        <Eye className="h-4 w-4 text-gray-400" />
                      )}
                    </Button>
                  </div>
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-xs text-red-600">Passwords don't match</p>
                  )}
                </div>

                <Button
                  onClick={handleUpdatePassword}
                  disabled={loading || !newPassword || !confirmPassword || newPassword !== confirmPassword}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2.5"
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating Password...
                    </>
                  ) : (
                    <>
                      <Lock className="mr-2 h-4 w-4" />
                      Update Password
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>

          {!submitted && (
            <CardFooter className="flex flex-col space-y-4 pt-4">
              <div className="text-center text-sm text-gray-600">
                Remember your password?{" "}
                <Button
                  variant="link"
                  onClick={() => router.push("/auth")}
                  className="text-blue-600 hover:text-blue-700 p-0 h-auto font-medium"
                  disabled={loading}
                >
                  Back to Login
                </Button>
              </div>
            </CardFooter>
          )}
        </Card>

        {/* Security Notice */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>🔒 Your password is encrypted and secure</p>
        </div>
      </div>
    </div>
  )
}
