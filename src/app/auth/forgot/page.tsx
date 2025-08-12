"use client";

import type React from "react";

import { useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Brain,
  Mail,
  ArrowLeft,
  Loader2,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "sent" | "error">(
    "idle"
  );
  const [errorMsg, setErrorMsg] = useState("");
  const router = useRouter();

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleReset = async () => {
    if (!email) {
      setStatus("error");
      setErrorMsg("Please enter your email address");
      return;
    }

    if (!validateEmail(email)) {
      setStatus("error");
      setErrorMsg("Please enter a valid email address");
      return;
    }

    setStatus("loading");
    setErrorMsg("");

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/update-password`,
      });

      if (error) {
        throw error;
      }

      setStatus("sent");
    } catch (error: any) {
      setStatus("error");
      setErrorMsg(error.message);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && status !== "loading") {
      handleReset();
    }
  };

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
          <p className="text-gray-600 mt-2">Reset your password</p>
        </div>

        <Card className="shadow-xl border-0 bg-white/80 backdrop-blur-sm">
          <CardHeader className="space-y-1 pb-6">
            <CardTitle className="text-2xl text-center">
              {status === "sent" ? "Check Your Email" : "Forgot Password?"}
            </CardTitle>
            <CardDescription className="text-center">
              {status === "sent"
                ? "We've sent you a password reset link"
                : "No worries! Enter your email and we'll send you a reset link"}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {status === "sent" ? (
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <div className="bg-green-100 p-3 rounded-full">
                    <CheckCircle className="h-8 w-8 text-green-600" />
                  </div>
                </div>

                <Alert className="border-green-200 bg-green-50">
                  <Mail className="h-4 w-4 text-green-600" />
                  <AlertDescription className="text-green-800">
                    Password reset link has been sent to{" "}
                    <strong>{email}</strong>
                  </AlertDescription>
                </Alert>

                <div className="text-sm text-gray-600 space-y-2">
                  <p>
                    Check your email and click the link to reset your password.
                  </p>
                  <p>Don't see the email? Check your spam folder.</p>
                </div>

                <Button
                  onClick={() => router.push("/auth")}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                >
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back to Login
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {status === "error" && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{errorMsg}</AlertDescription>
                  </Alert>
                )}

                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email Address
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="Enter your email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onKeyPress={handleKeyPress}
                      className="pl-10"
                      disabled={status === "loading"}
                      autoFocus
                    />
                  </div>
                  <p className="text-xs text-gray-500">
                    We'll send a password reset link to this email address
                  </p>
                </div>

                <Button
                  onClick={handleReset}
                  disabled={status === "loading" || !email}
                  className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-medium py-2.5"
                >
                  {status === "loading" ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending Reset Link...
                    </>
                  ) : (
                    <>
                      <Mail className="mr-2 h-4 w-4" />
                      Send Reset Link
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>

          {status !== "sent" && (
            <CardFooter className="flex flex-col space-y-4 pt-4">
              <div className="text-center text-sm text-gray-600">
                Remember your password?{" "}
                <Button
                  variant="link"
                  onClick={() => router.push("/auth")}
                  className="text-blue-600 hover:text-blue-700 p-0 h-auto font-medium"
                  disabled={status === "loading"}
                >
                  Back to Login
                </Button>
              </div>
            </CardFooter>
          )}
        </Card>

        {/* Additional Help */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>
            Still having trouble?{" "}
            <Button
              variant="link"
              className="text-blue-600 hover:text-blue-700 p-0 h-auto text-sm"
              onClick={() => {
                // You can add contact support functionality here
                window.location.href = "mailto:support@quizmaster.com";
              }}
            >
              Contact Support
            </Button>
          </p>
        </div>
      </div>
    </div>
  );
}
