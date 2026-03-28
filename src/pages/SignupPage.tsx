import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { GraduationCap, ArrowLeft, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import { warmUpServer } from "@/lib/api";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [role, setRole] = useState<"teacher" | "student">("student");
  const [registerNumber, setRegisterNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  useEffect(() => { warmUpServer(); }, []);

  const validateRegisterNumber = (val: string) => {
    return /^6176AC\d{2}UCS\d{3}$/.test(val);
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === "student" && !validateRegisterNumber(registerNumber)) {
      toast.error("Invalid register number format. Example: 6176AC22UCS078");
      return;
    }
    setLoading(true);
    const { error } = await signUp(email, password, fullName, role, role === "student" ? registerNumber : undefined);
    setLoading(false);
    if (error) {
      if (error.message.toLowerCase().includes("already registered")) {
        toast.error("An account with this email already exists. Please sign in instead.", {
          action: {
            label: "Sign In",
            onClick: () => navigate("/login")
          }
        });
      } else {
        toast.error(error.message);
      }
    } else {
      toast.success("Account created successfully! You can now log in.");
      navigate("/login");
    }
  };

  return (
    <div className="min-h-screen gradient-hero flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} className="w-full max-w-xl">
        <Card className="shadow-elevated border-0">
          <CardHeader className="text-center space-y-2">
            <Link to="/" className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </Link>
            <div className="mx-auto w-14 h-14 rounded-xl gradient-primary flex items-center justify-center">
              <GraduationCap className="h-7 w-7 text-primary-foreground" />
            </div>
            <CardTitle className="text-2xl font-display">
              Create Account
            </CardTitle>
            <CardDescription>
              Join SmartPaper AI as a teacher or student
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input id="fullName" value={fullName} onChange={e => setFullName(e.target.value)} placeholder="John Doe" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required minLength={6} />
              </div>
              <div className="space-y-3">
                <Label>I am a</Label>
                <RadioGroup value={role} onValueChange={(v: "teacher" | "student") => setRole(v)} className="flex gap-4">
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="teacher" id="teacher" />
                    <Label htmlFor="teacher" className="cursor-pointer">Teacher</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="student" id="student" />
                    <Label htmlFor="student" className="cursor-pointer">Student</Label>
                  </div>
                </RadioGroup>
              </div>
              {role === "student" && (
                <div className="space-y-2 animate-fade-in">
                  <Label htmlFor="regNo">Register Number</Label>
                  <Input id="regNo" value={registerNumber} onChange={e => setRegisterNumber(e.target.value)} placeholder="6176AC22UCS078" required />
                  <p className="text-xs text-muted-foreground">Format: 6176ACYYUCSXXX</p>
                </div>
              )}
              <Button type="submit" className="w-full gradient-primary text-primary-foreground" disabled={loading}>
                {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" /> Creating Account...</> : "Sign Up"}
              </Button>
            </form>
            <p className="text-center text-sm text-muted-foreground mt-4">
              Already have an account?{" "}
              <Link to="/login" className="text-primary hover:underline font-medium">Sign In</Link>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
