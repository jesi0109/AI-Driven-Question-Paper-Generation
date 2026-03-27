import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { GraduationCap, Brain, FileText, Users } from "lucide-react";
import { motion } from "framer-motion";

export default function LandingPage() {
  return (
    <div className="min-h-screen gradient-hero flex flex-col">
      <nav className="flex items-center justify-between px-6 py-4 no-print">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg gradient-primary flex items-center justify-center">
            <GraduationCap className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-display font-bold text-primary-foreground">SmartPaper AI</span>
        </div>
        <div className="flex gap-3">
          <Link to="/login">
            <Button className="gradient-accent text-accent-foreground">Login</Button>
          </Link>
          <Link to="/signup">
            <Button className="gradient-primary text-primary-foreground">Sign Up</Button>
          </Link>
        </div>
      </nav>

      <main className="flex-1 flex items-center justify-center px-6">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <h1 className="text-4xl md:text-6xl font-display font-bold text-primary-foreground mb-6 leading-tight">
              AI-Powered Question Paper
              <span className="block bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
                Generation System
              </span>
            </h1>
            <p className="text-lg md:text-xl text-blue-200/80 mb-10 max-w-2xl mx-auto">
              Automate exam paper creation with intelligent question generation, 
              Bloom's taxonomy mapping, and comprehensive learning management.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/signup">
                <Button size="lg" className="gradient-primary text-primary-foreground px-8 text-lg h-12">
                  Sign Up
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" className="gradient-accent text-accent-foreground px-8 text-lg h-12">
                  Login
                </Button>
              </Link>
            </div>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: 40 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ duration: 0.7, delay: 0.3 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20"
          >
            {[
              { icon: Brain, title: "AI Question Generation", desc: "Generate questions from syllabus with CO & Bloom's mapping" },
              { icon: FileText, title: "Paper Formatting", desc: "University-style papers with download & print support" },
              { icon: Users, title: "Student-Teacher Portal", desc: "Share notes, lectures, and announcements seamlessly" },
            ].map((item, i) => (
              <div key={i} className="rounded-xl bg-white/5 backdrop-blur-sm border border-white/10 p-6 text-left">
                <item.icon className="h-8 w-8 text-blue-400 mb-3" />
                <h3 className="font-display font-semibold text-primary-foreground mb-2">{item.title}</h3>
                <p className="text-sm text-blue-200/60">{item.desc}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
