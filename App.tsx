import { useState, useRef } from "react";
import { Button } from "./components/ui/button";
import { Input } from "./components/ui/input";
import { Card } from "./components/ui/card";
import { Badge } from "./components/ui/badge";
import { Toaster } from "./components/ui/sonner";
import { motion } from "framer-motion";
import {
  Mail,
  ChevronRight,
  Sparkles,
  Copy,
  Check,
  CalendarDays,
} from "lucide-react";
import { toast } from "sonner";

export default function App() {
  const [email, setEmail] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [generatedEmail, setGeneratedEmail] = useState("");
  const [emailError, setEmailError] = useState("");
  const [emailLoading, setEmailLoading] = useState(false);
  const newTabRef = useRef<Window | null>(null);

  const generateUserEmail = async (userEmail: string): Promise<string> => {
    // Demo mode - API not yet ready
    // return 'demo@dining.mori.page';

    // Uncomment when API is ready:
    try {
      const response = await fetch(
        `/api/generateHash?email=${encodeURIComponent(userEmail)}`
      );
      const data = await response.json();
      return data.email;
    } catch (error) {
      console.error("Failed to generate email:", error);
      return "Error...reload page";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailError("");

    if (!email) {
      setEmailError("Please enter an email address");
      return;
    }

    if (!email.toLowerCase().endsWith("@umass.edu")) {
      setEmailError(
        "Please use a valid UMass email address ending in @umass.edu"
      );
      return;
    }

    setIsSubmitted(true);
    setEmailLoading(true);
    const newEmail = await generateUserEmail(email);
    setGeneratedEmail(newEmail);
    setEmailLoading(false);
  };

  const handleLoginClick = () => {
    if (newTabRef.current && !newTabRef.current.closed) {
      newTabRef.current.location.href =
        "https://get.cbord.com/umass/full/history.php";
      newTabRef.current.focus();
    } else {
      newTabRef.current = window.open(
        "https://get.cbord.com/umass/full/login.php"
      );
    }
  };

  const handleCopyEmail = () => {
    navigator.clipboard.writeText(generatedEmail);
    setCopied(true);
    toast.success("Email address copied to clipboard!");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-black relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-linear-to-br from-black via-neutral-950 to-black" />

      {/* Subtle ambient shapes (trimmed) */}
      <div className="absolute inset-0 pointer-events-none">
        <motion.div
          className="absolute -top-10 -left-24 w-[34rem] h-[34rem] rounded-full bg-linear-to-br from-red-900/40 to-rose-800/30 blur-3xl"
          animate={{ scale: [1, 1.06, 1], rotate: [0, 25, 0] }}
          transition={{ duration: 26, repeat: Infinity }}
        />
        <motion.div
          className="absolute top-1/3 right-0 w-[30rem] h-[30rem] rounded-full bg-linear-to-br from-blue-900/30 to-indigo-700/20 blur-3xl"
          animate={{ scale: [1, 1.1, 1], y: [0, -24, 0] }}
          transition={{ duration: 22, repeat: Infinity }}
        />
        {/* Faint grid texture */}
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(to right,#fff 1px,transparent 1px),linear-gradient(to bottom,#fff 1px,transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage:
              "linear-gradient(to bottom,transparent,black 10%,black 90%,transparent)",
          }}
        />
      </div>

      <div className="relative z-10 mx-auto px-5 pt-8 md:pt-12 pb-10 max-w-3xl">
        {/* Hero Section */}
        <section className="relative mb-12">
          {/* Stamp */}
          {/* <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-900 text-white text-[10px] tracking-widest uppercase shadow-sm ring-1 ring-white/10">
            <span>UMASS.FOOD</span>
            <span className="opacity-70">Wrapped</span>
          </div> */}

          {/* Headline */}
          <div className="relative">
            <motion.h1
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="mt-4 leading-[0.85] font-bold select-none pr-20 md:pr-32"
              style={{ fontFamily: "'Bebas Neue', sans-serif" }}
            >
              <span className="block text-[clamp(2.4rem,9.2vw,6.5rem)] bg-linear-to-r from-red-900 to-rose-800 bg-clip-text text-transparent">
                Meal Plan
              </span>
              <span className="block text-[clamp(2.4rem,9.2vw,6.5rem)] text-white">
                Wrapped
              </span>
            </motion.h1>
            {/* Logo sits to the right of the title, within the same vertical space */}
            <img
              src="/logo.png"
              alt="UMass.FOOD logo"
              className=" sm:block p-2 absolute top-0 right-0 w-32 md:w-52 lg:w-52 object-contain pointer-events-none select-none drop-shadow-[0_6px_16px_rgba(0,0,0,0.35)]"
              decoding="async"
              loading="eager"
            />
          </div>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="mt-4 max-w-md text-sm md:text-base text-gray-300"
          >
            See where, when, and how you ate.
            <br />
            Track value vs pay-per-swipe.
          </motion.p>

          {/* Primary CTA panel */}
          <div className="relative mt-8">
            <div className="absolute -top-3 left-6 z-20">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-900 text-white text-[10px] tracking-widest uppercase shadow ring-1 ring-white/20">
                Access your report
              </span>
            </div>
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="relative z-10 rounded-xl md:rounded-2xl border border-white/10 bg-white/[0.06] backdrop-blur-xl shadow-2xl overflow-hidden"
            >
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 opacity-[0.04]"
                style={{
                  backgroundImage:
                    "linear-gradient(to right,#fff 1px,transparent 1px),linear-gradient(to bottom,#fff 1px,transparent 1px)",
                  backgroundSize: "22px 22px",
                }}
              />
              <div className="p-4 md:p-5">
                {!isSubmitted ? (
                  <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="space-y-1 text-center mb-4">
                      <h2 className="text-white text-lg mt-1.5">
                        Enter your email
                      </h2>
                      {/* <p className="text-gray-400 text-xs">
                        Must end in @umass.edu
                      </p> */}
                    </div>

                    <div className="space-y-2 mb-3">
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 w-5 h-5" />
                        <Input
                          id="email"
                          type="email"
                          placeholder="you@umass.edu"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setEmailError("");
                          }}
                          className={`pl-11 rounded-xl bg-black/30 border-white/15 text-white placeholder:text-gray-500 focus:border-red-800 focus:ring-red-800 ${
                            emailError
                              ? "border-red-500 focus:border-red-500 focus:ring-red-500"
                              : ""
                          }`}
                          required
                        />
                      </div>
                      {emailError && (
                        <p className="text-red-400 text-xs">{emailError}</p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      className="w-full bg-linear-to-r from-red-900 to-rose-800 hover:from-red-800 hover:to-rose-700 text-white shadow-lg shadow-red-900/30 gap-2 mb-4"
                    >
                      Continue
                      <ChevronRight className="w-4 h-4" />
                    </Button>

                    <p className="text-[11px] text-gray-400 text-center">
                      We parse your GET transaction history and email you a
                      private report.
                    </p>
                  </form>
                ) : (
                  <div className="space-y-5">
                    {/* Step cards condensed */}
                    <div className="grid gap-5">
                      <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
                        <div className="flex gap-4">
                          <Badge className="bg-yellow-400 text-black font-semibold h-7 w-7 rounded-full flex items-center justify-center">
                            1
                          </Badge>
                          <div className="space-y-3 flex-1">
                            <p className="text-white text-sm">
                              Login to GET and view transaction history.
                            </p>
                            <Button
                              onClick={handleLoginClick}
                              className="w-full bg-linear-to-r from-red-900 to-rose-800 hover:from-red-800 hover:to-rose-700 text-white h-auto py-2 text-sm"
                            >
                              Open GET Portal
                            </Button>
                            <p className="text-gray-400 text-xs flex items-center gap-1">
                              <CalendarDays className="w-4 h-4" />
                              Click &quot;View All Transaction History&quot;
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
                        <div className="flex gap-4">
                          <Badge className="bg-yellow-400 text-black font-semibold h-7 w-7 rounded-full flex items-center justify-center">
                            2
                          </Badge>
                          <div className="space-y-3 flex-1">
                            <p className="text-white text-sm">
                              Email your history to the generated address.
                            </p>
                            <div
                              onClick={
                                emailLoading ? undefined : handleCopyEmail
                              }
                              className={`group relative bg-black/30 border border-white/15 rounded-lg px-4 py-2.5 ${
                                emailLoading
                                  ? "cursor-default"
                                  : "cursor-pointer hover:bg-black/40"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <code className="text-cyan-400 text-xs truncate pr-2">
                                  {emailLoading ? "loading..." : generatedEmail}
                                </code>
                                {!emailLoading && (
                                  <div>
                                    {copied ? (
                                      <Check className="w-4 h-4 text-green-400" />
                                    ) : (
                                      <Copy className="w-4 h-4 text-gray-400 group-hover:text-gray-300" />
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                            <p className="text-gray-400 text-xs">
                              Tap to copy address.
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-white/5 border border-white/10 p-5">
                        <div className="flex gap-4">
                          <Badge className="bg-yellow-400 text-black font-semibold h-7 w-7 rounded-full flex items-center justify-center">
                            3
                          </Badge>
                          <div className="space-y-2 flex-1">
                            <p className="text-white text-sm">
                              Receive your Meal Plan Wrapped email.
                            </p>
                            <p className="text-gray-400 text-xs">
                              Check spam if it doesn’t arrive soon.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Demo card */}
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-5"
          >
            <div className="rounded-xl bg-white/8 border border-white/15 px-5 py-4 flex items-center justify-between">
              <div>
                <p className="text-white text-sm font-medium">
                  Not a UMass student?
                </p>
                <p className="text-gray-400 text-xs">View a demo report.</p>
              </div>
              <a
                href="https://umass.food/report/mLYNG9"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-linear-to-r from-red-900 to-rose-800 hover:from-red-800 hover:to-rose-700 text-white px-4 py-2 text-sm shadow-lg shadow-red-900/25"
              >
                View demo
                <ChevronRight className="w-4 h-4" />
              </a>
            </div>
          </motion.div>

          <div className="mt-4 text-[11px] text-gray-500 ml-2">
            Powered by GET data
          </div>
        </section>
      </div>
      <Toaster />
    </div>
  );
}
