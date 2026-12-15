"use client";

import Image from "next/image";
import Link from "next/link";
import { Search, MapPin, Calendar, Users, Star, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import api from "@/lib/api";

export default function Home() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWorkspaces = async () => {
      try {
        const res = await api.get("/workspaces");
        setWorkspaces(res.data);
      } catch (err) {
        console.error("Failed to fetch workspaces", err);
      } finally {
        setLoading(false);
      }
    };
    fetchWorkspaces();
  }, []);

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative h-[85vh] flex items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
          <Image
            src="/hero-bg.png"
            alt="Premium Coworking Space"
            fill
            className="object-cover brightness-[0.7]"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/20 to-background" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center text-white">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-5xl md:text-7xl font-bold mb-6 tracking-tight leading-tight"
          >
            Find Your Perfect <br />
            <span className="gradient-text">Workspace</span> Anywhere
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-xl md:text-2xl text-white/90 mb-12 max-w-2xl mx-auto font-light"
          >
            From hot desks to private suites, book the space you need to thrive in the world's most innovative locations.
          </motion.p>



          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="mt-8"
          >
            <Link href="/smart-recommend" className="inline-flex items-center gap-2 text-white/80 hover:text-white transition-colors bg-white/10 px-4 py-2 rounded-full border border-white/10 backdrop-blur-sm">
              <span className="bg-gradient-to-r from-pink-500 to-purple-500 text-transparent bg-clip-text font-bold">✨ New</span>
              try our AI Workspace Matcher
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>
        </div>
      </section>



      {/* Trust Section */}
      <section className="bg-secondary/30 py-24 px-6 border-y border-border">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-16 text-foreground">Trusted by 5,000+ teams worldwide</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-12 items-center opacity-50 grayscale hover:grayscale-0 transition-opacity duration-500">
            {/* Simple placeholders for logos */}
            <div className="text-xl font-black text-foreground">TECHCO</div>
            <div className="text-xl font-black text-foreground">SPACE X</div>
            <div className="text-xl font-black text-foreground">GLOBAL</div>
            <div className="text-xl font-black text-foreground">INNOVATE</div>
            <div className="text-xl font-black text-foreground">NEXUS</div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <div className="max-w-5xl mx-auto bg-primary rounded-[3rem] p-12 md:p-20 relative overflow-hidden text-center text-primary-foreground">
          <div className="absolute top-0 right-0 w-64 h-64 bg-accent/20 rounded-full blur-3xl -mr-20 -mt-20" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -ml-20 -mb-20" />

          <h2 className="text-4xl md:text-5xl font-bold mb-6 relative z-10">Own a space? List it today.</h2>
          <p className="text-xl text-primary-foreground/80 mb-10 max-w-2xl mx-auto relative z-10 font-light">
            Monetize your empty offices or meeting rooms. Reach thousands of potential clients looking for their next workspace.
          </p>
          <button className="bg-primary-foreground text-primary px-10 py-4 rounded-full font-bold text-lg hover:bg-secondary transition-all shadow-xl active:scale-95 relative z-10">
            Start Hosting Now
          </button>
        </div>
      </section>
    </div>
  );
}
