import { useState } from 'react'
import { z } from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { IconFacebook, IconGithub } from '@/assets/brand-icons'
import { useAuthStore } from '@/stores/auth-store'
import { apiService } from '@/lib/api-service'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/password-input'

const formSchema = z.object({
  email: z.email({
    error: (iss) => (iss.input === '' ? 'Please enter your email' : undefined),
  }),
  password: z
    .string()
    .min(1, 'Please enter your password')
    .min(7, 'Password must be at least 7 characters long'),
})

interface UserAuthFormProps extends React.HTMLAttributes<HTMLFormElement> {
  redirectTo?: string
}

export function UserAuthForm({
  className,
  redirectTo,
  ...props
}: UserAuthFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const navigate = useNavigate()
  const { auth } = useAuthStore()

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  })

  async function onSubmit(data: z.infer<typeof formSchema>) {
    setIsLoading(true)

    try {
      await toast.promise(
        apiService.login(data.email, data.password),
        {
          loading: 'Signing in...',
          success: (response) => {
            // Set user and access token
            const user = {
              id: response.user?.id,
              email: response.user?.email || data.email,
              firstName: response.user?.firstName,
              lastName: response.user?.lastName,
              role: response.user?.role || ['user'],
              isActive: response.user?.isActive,
            }

            // Ensure token is a valid string
            const token = response.token
            if (!token || typeof token !== 'string') {
              throw new Error('Invalid token received from server')
            }

            auth.setUser(user)
            auth.setAccessToken(token)
            
            if (response.refreshToken) {
              auth.setRefreshToken(response.refreshToken)
            }

            // Verify token is stored
            const storedToken = localStorage.getItem('accessToken')
            if (!storedToken || storedToken === 'undefined') {
              console.error('Token was not stored correctly')
            }

            // Redirect to the stored location or default to dashboard
            const targetPath = redirectTo || '/'
            navigate({ to: targetPath, replace: true })

            return `Welcome back, ${data.email}!`
          },
          error: (error: any) => {
            setIsLoading(false)
            // Log error for debugging
            console.error('Login error details:', {
              message: error.message,
              response: error.response?.data,
              status: error.response?.status,
            })
            
            // Show more detailed error message
            const errorMessage = 
              error.response?.data?.error?.message ||
              error.response?.data?.message ||
              error.message ||
              'Failed to sign in'
            
            return errorMessage
          },
        }
      )
    } catch (error: any) {
      setIsLoading(false)
      toast.error(error.response?.data?.error?.message || error.message || 'Failed to sign in')
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className={cn('grid gap-3', className)}
        {...props}
      >
        <FormField
          control={form.control}
          name='email'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder='name@example.com' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='password'
          render={({ field }) => (
            <FormItem className='relative'>
              <FormLabel>Password</FormLabel>
              <FormControl>
                <PasswordInput placeholder='********' {...field} />
              </FormControl>
              <FormMessage />
              <Link
                to='/forgot-password'
                className='text-muted-foreground absolute end-0 -top-0.5 text-sm font-medium hover:opacity-75'
              >
                Forgot password?
              </Link>
            </FormItem>
          )}
        />
        <Button className='mt-2' disabled={isLoading}>
          {isLoading ? <Loader2 className='animate-spin' /> : <LogIn />}
          Sign in
        </Button>

        <div className='relative my-2'>
          <div className='absolute inset-0 flex items-center'>
            <span className='w-full border-t' />
          </div>
          <div className='relative flex justify-center text-xs uppercase'>
            <span className='bg-background text-muted-foreground px-2'>
              Or continue with
            </span>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-2'>
          <Button variant='outline' type='button' disabled={isLoading}>
            <IconGithub className='h-4 w-4' /> GitHub
          </Button>
          <Button variant='outline' type='button' disabled={isLoading}>
            <IconFacebook className='h-4 w-4' /> Facebook
          </Button>
        </div>
      </form>
    </Form>
  )
}
