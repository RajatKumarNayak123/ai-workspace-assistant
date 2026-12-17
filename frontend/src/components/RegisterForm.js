"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
    UserPlus,
    User,
    Mail,
    Lock,
    Eye,
    EyeOff,
    Loader2,
    ArrowLeft,
    ShieldCheck,
} from "lucide-react";
import { API_BASE_URL } from "../services/apiBase.js";

export default function RegisterForm() {
    const router = useRouter();

    const [step, setStep] = useState("register");

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [otp, setOtp] = useState("");

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [resendCooldown, setResendCooldown] = useState(0);

    useEffect(() => {
        if (resendCooldown <= 0) return;

        const timer = setTimeout(() => {
            setResendCooldown((previous) => Math.max(0, previous - 1));
        }, 1000);

        return () => clearTimeout(timer);
    }, [resendCooldown]);

    const getErrorMessage = (data, fallback) => {
        if (typeof data.detail === "string") return data.detail;
        if (typeof data.message === "string") return data.message;
        return fallback;
    };

    // REQUEST SIGNUP OTP
    const handleRegister = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
            setError("Please fill in all fields.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_BASE_URL}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    full_name: fullName.trim(),
                    email: email.trim(),
                    password,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(getErrorMessage(data, "Unable to send verification OTP."));
            }

            setStep("verify");
            setOtp("");
            setResendCooldown(60);
            setSuccess("Verification OTP sent to your email.");
        } catch (err) {
            setError(err.message || "Unable to start registration.");
        } finally {
            setLoading(false);
        }
    };

    // VERIFY SIGNUP OTP
    const handleVerifyOTP = async (event) => {
        event.preventDefault();
        setError("");
        setSuccess("");

        if (!/^\d{6}$/.test(otp)) {
            setError("Please enter a valid 6-digit OTP.");
            return;
        }

        try {
            setLoading(true);

            const response = await fetch(`${API_BASE_URL}/register/verify-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: email.trim(),
                    otp,
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(getErrorMessage(data, "OTP verification failed."));
            }

            setSuccess("Email verified and account created. Redirecting to login...");

            setTimeout(() => {
                router.push("/login");
            }, 1200);
        } catch (err) {
            setError(err.message || "Unable to verify OTP.");
        } finally {
            setLoading(false);
        }
    };

    // RESEND SIGNUP OTP
    const handleResendOTP = async () => {
        setError("");
        setSuccess("");

        try {
            setLoading(true);

            const response = await fetch(`${API_BASE_URL}/register/resend-otp`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: email.trim() }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(getErrorMessage(data, "Unable to resend OTP."));
            }

            setOtp("");
            setResendCooldown(60);
            setSuccess("A new verification OTP has been sent.");
        } catch (err) {
            setError(err.message || "Unable to resend OTP.");
        } finally {
            setLoading(false);
        }
    };

    const handleBack = () => {
        setStep("register");
        setOtp("");
        setError("");
        setSuccess("");
    };

    return (
        <div className="login-page">
            <div className="login-card register-card">

                <button
                    type="button"
                    className="forgot-back-button"
                    onClick={() => step === "verify" ? handleBack() : router.push("/login")}
                >
                    <ArrowLeft size={16} />
                    {step === "verify" ? "Back to registration" : "Back to login"}
                </button>

                <div className="login-header">
                    <div className="login-icon">
                        {step === "verify" ? (
                            <ShieldCheck size={24} />
                        ) : (
                            <UserPlus size={24} />
                        )}
                    </div>

                    <h1>
                        {step === "verify" ? "Verify your email" : "Create an account"}
                    </h1>

                    <p>
                        {step === "verify"
                            ? "Enter the 6-digit verification code sent to your email"
                            : "Join your AI Workspace Assistant"}
                    </p>
                </div>

                {step === "register" ? (
                    <form className="login-form" onSubmit={handleRegister}>

                        <div className="login-field">
                            <label>Full name</label>
                            <div className="login-input-wrapper">
                                <User size={17} />
                                <input
                                    type="text"
                                    value={fullName}
                                    onChange={(event) => setFullName(event.target.value)}
                                    placeholder="Enter your full name"
                                    autoComplete="name"
                                />
                            </div>
                        </div>

                        <div className="login-field">
                            <label>Email address</label>
                            <div className="login-input-wrapper">
                                <Mail size={17} />
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(event) => setEmail(event.target.value)}
                                    placeholder="you@example.com"
                                    autoComplete="email"
                                />
                            </div>
                        </div>

                        <div className="login-field">
                            <label>Password</label>
                            <div className="login-input-wrapper">
                                <Lock size={17} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
                                    placeholder="Create a password"
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowPassword((previous) => !previous)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        <div className="login-field">
                            <label>Confirm password</label>
                            <div className="login-input-wrapper">
                                <Lock size={17} />
                                <input
                                    type={showConfirmPassword ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(event) => setConfirmPassword(event.target.value)}
                                    placeholder="Confirm your password"
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    className="password-toggle"
                                    onClick={() => setShowConfirmPassword((previous) => !previous)}
                                    aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                >
                                    {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>
                        </div>

                        {error && <div className="login-error">{error}</div>}
                        {success && <div className="login-success">{success}</div>}

                        <button type="submit" className="login-submit" disabled={loading}>
                            {loading ? (
                                <>
                                    <Loader2 size={18} className="login-spinner" />
                                    Sending verification OTP...
                                </>
                            ) : (
                                <>
                                    <UserPlus size={18} />
                                    Create account
                                </>
                            )}
                        </button>
                    </form>
                ) : (
                    <form className="login-form" onSubmit={handleVerifyOTP}>

                        <div className="login-field">
                            <label>Email address</label>
                            <div className="login-input-wrapper">
                                <Mail size={17} />
                                <input type="email" value={email} readOnly />
                            </div>
                        </div>

                        <div className="login-field">
                            <label>6-digit verification code</label>
                            <div className="login-input-wrapper">
                                <ShieldCheck size={17} />
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="one-time-code"
                                    maxLength={6}
                                    value={otp}
                                    onChange={(event) =>
                                        setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                                    }
                                    placeholder="Enter OTP"
                                />
                            </div>
                        </div>

                        {error && <div className="login-error">{error}</div>}
                        {success && <div className="login-success">{success}</div>}

                        <button type="submit" className="login-submit" disabled={loading}>
                            {loading ? (
                                <>
                                    <Loader2 size={18} className="login-spinner" />
                                    Verifying...
                                </>
                            ) : (
                                <>
                                    <ShieldCheck size={18} />
                                    Verify email
                                </>
                            )}
                        </button>

                        <div className="register-link">
                            <span>
                                {resendCooldown > 0
                                    ? `Resend OTP in ${resendCooldown}s`
                                    : "Didn't receive the OTP?"}
                            </span>

                            <button
                                type="button"
                                onClick={handleResendOTP}
                                disabled={loading || resendCooldown > 0}
                            >
                                Resend OTP
                            </button>
                        </div>
                    </form>
                )}

                {step === "register" && (
                    <div className="register-link">
                        <span>Already have an account?</span>
                        <button type="button" onClick={() => router.push("/login")}>
                            Sign in
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
