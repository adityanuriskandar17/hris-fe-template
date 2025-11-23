import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const createCompanySchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  registrationNo: z.string().optional(),
  address: z.string().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  tenantId: z.string().min(1, 'Tenant is required'),
})

const updateCompanySchema = z.object({
  name: z.string().min(1, 'Company name is required'),
  registrationNo: z.string().optional(),
  address: z.string().optional(),
  timezone: z.string().optional(),
  currency: z.string().optional(),
  tenantId: z.string().optional(),
})

type CompanyFormValues = z.infer<typeof createCompanySchema>

type CompanyDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  company?: any
  tenants?: any[]
  onSubmit: (data: CompanyFormValues) => void
  isLoading: boolean
}

export function CompanyDialog({
  open,
  onOpenChange,
  company,
  tenants = [],
  onSubmit,
  isLoading,
}: CompanyDialogProps) {
  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(company ? updateCompanySchema : createCompanySchema),
    defaultValues: {
      name: '',
      registrationNo: '',
      address: '',
      timezone: 'UTC',
      currency: 'USD',
      tenantId: '',
    },
  })

  useEffect(() => {
    if (company) {
      form.reset({
        name: company.name || '',
        registrationNo: company.registrationNo || '',
        address: company.address || '',
        timezone: company.timezone || 'UTC',
        currency: company.currency || 'USD',
        tenantId: company.tenantId || '',
      })
    } else {
      form.reset({
        name: '',
        registrationNo: '',
        address: '',
        timezone: 'UTC',
        currency: 'USD',
        tenantId: '',
      })
    }
  }, [company, form, open])

  const handleSubmit = (data: CompanyFormValues) => {
    onSubmit(data)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className='sm:max-w-[500px]'>
        <DialogHeader>
          <DialogTitle>{company ? 'Edit Company' : 'Create Company'}</DialogTitle>
          <DialogDescription>
            {company
              ? 'Update company information below.'
              : 'Enter company information to create a new company.'}
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className='space-y-4'>
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Company Name</FormLabel>
                  <FormControl>
                    <Input placeholder='Acme Corporation' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='registrationNo'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Registration Number</FormLabel>
                  <FormControl>
                    <Input placeholder='123456789' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='address'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Address</FormLabel>
                  <FormControl>
                    <Textarea placeholder='123 Main St, Anytown, USA' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!company && (
              <FormField
                control={form.control}
                name='tenantId'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tenant</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder='Select a tenant' />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {tenants.length > 0 ? (
                          tenants.map((tenant) => (
                            <SelectItem key={tenant.id} value={tenant.id}>
                              {tenant.name} ({tenant.companyName})
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value='' disabled>
                            No tenants available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <div className='grid grid-cols-2 gap-4'>
              <FormField
                control={form.control}
                name='timezone'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Timezone</FormLabel>
                    <FormControl>
                      <Input placeholder='UTC' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name='currency'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Currency</FormLabel>
                    <FormControl>
                      <Input placeholder='USD' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <DialogFooter>
              <Button type='button' variant='outline' onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type='submit' disabled={isLoading}>
                {isLoading ? 'Saving...' : company ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

