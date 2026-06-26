import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAuth } from '../../context/AuthContext';

const RegisterForm = () => {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [conformPassword, setConformPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const [errors, setErrors] = useState({
    name: "",
    email: "",
    password: "",
    conformPassword: "",
    form: "",
  });

  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    conformPassword: false,
  });

  const validate = () => {
    const newErrors = {};

    if (!name.trim() || !email.trim() || !password.trim() || !conformPassword.trim()) {
      newErrors.form = "All fields are required.";
      if (!name.trim()) newErrors.name = true;
      if (!email.trim()) newErrors.email = true;
      if (!password.trim()) newErrors.password = true;
      if (!conformPassword.trim()) newErrors.conformPassword = true;
    }

    setErrors(newErrors);

    // Mark fields as touched so inline red borders can still display
    if (Object.keys(newErrors).length > 0) {
      setTouched({ name: true, email: true, password: true });
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      // Pass all 4 fields required by AuthContext
      await register(name, email, password, conformPassword);
      navigate('/');
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        form: err.message || "Failed to create one. Please try again.",
      }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className='min-h-screen w-full flex items-center justify-center p-4 md:p-8 bg-zinc-50 dark:bg-zinc-950'>
      <div className='flex flex-col md:flex-row w-full max-w-5xl bg-white dark:bg-zinc-900 border rounded-2xl shadow-xl overflow-hidden'>

        {/* Right Form Section */}
        <div className='w-full md:w-1/2 flex flex-col justify-center p-8 md:p-12 lg:p-16'>
          <div className='mb-8 text-center md:text-left'>
            <h1 className='text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50'>
              Create a new account
            </h1>
            <p className='text-sm text-zinc-500 mt-2'>
              Please enter your details to sign up.
            </p>
          </div>

          <form onSubmit={handleSubmit} className='flex flex-col gap-5'>

            <div className='flex flex-col gap-2 text-left'>
              <Label htmlFor="name" className="font-semibold text-zinc-700 dark:text-zinc-300">
                Name <span className='text-red-500'>*</span>
              </Label>
              <Input
                id="name"
                type="text"
                placeholder="Ram"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched(prev => ({ ...prev, name: true }))}
                className={`py-6 text-base ${touched.name && errors.name ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                aria-invalid={touched.name && !!errors.name}
              />
            </div>

            {/* Email Field */}
            <div className='flex flex-col gap-2 text-left'>
              <Label htmlFor="email" className="font-semibold text-zinc-700 dark:text-zinc-300">
                Email <span className='text-red-500'>*</span>
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched(prev => ({ ...prev, email: true }))}
                className={`py-6 text-base ${touched.email && errors.email ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                aria-invalid={touched.email && !!errors.email}
              />
            </div>

            {/* Password Field */}
            <div className='flex flex-col gap-2 text-left'>
              <Label htmlFor="password" className="font-semibold text-zinc-700 dark:text-zinc-300">
                Password <span className='text-red-500'>*</span>
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => setTouched(prev => ({ ...prev, password: true }))}
                className={`py-6 text-base ${touched.password && errors.password ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                aria-invalid={touched.password && !!errors.password}
              />
            </div>

            {/* Conform Password Field */}
            <div className='flex flex-col gap-2 text-left'>
              <Label htmlFor="conformPassword" className="font-semibold text-zinc-700 dark:text-zinc-300">
                Confirm Password <span className='text-red-500'>*</span>
              </Label>
              <Input
                id="conformPassword"
                type="password"
                placeholder="••••••••"
                value={conformPassword}
                onChange={(e) => setConformPassword(e.target.value)}
                onBlur={() => setTouched(prev => ({ ...prev, conformPassword: true }))}
                className={`py-6 text-base ${touched.conformPassword && errors.conformPassword ? 'border-red-500 focus-visible:ring-red-500' : ''}`}
                aria-invalid={touched.conformPassword && !!errors.conformPassword}
              />
              {password !== conformPassword && (
                <p className="text-red-500 text-sm text-left font-medium bg-red-50 dark:bg-red-900/10 p-3 rounded-lg border border-red-100 dark:border-red-900/20">
                  {password !== conformPassword ? "Passwords do not match" : ""}
                </p>
              )}
            </div>

            {/* General Form Error (e.g., from Firebase Auth) */}
            {errors.form && (
              <p className="text-red-500 text-sm text-center font-medium bg-red-50 dark:bg-red-900/10 p-3 rounded-lg border border-red-100 dark:border-red-900/20">
                {errors.form}
              </p>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={loading}
              className="py-6 w-full text-lg mt-2 font-semibold shadow-md"
            >
              {loading ? "Creating one..." : "Sign Up"}
            </Button>

            {/* Sign Up Link */}
            <div className="text-center mt-4">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Already have an account{" "}
                <Link to="/login" className="font-semibold text-blue-600 hover:text-blue-500 hover:underline">
                  Sign in
                </Link>
              </p>
            </div>

          </form>
        </div>

        {/* Right Image Section (Hidden on mobile, 50% width on desktop) */}
        <div className='w-full md:w-1/2 bg-zinc-100 dark:bg-zinc-800 hidden md:block'>
          <img
            src="/assets/images/img.png"
            alt="register Illustration"
            className='w-full h-full object-cover'
            onError={(e) => { e.target.style.display = 'none' }} // Fallback if path is incorrect
          />
        </div>

      </div>
    </div>
  )
}

export default RegisterForm;