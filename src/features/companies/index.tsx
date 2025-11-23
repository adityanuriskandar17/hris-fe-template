import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ConfigDrawer } from '@/components/config-drawer'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { Search } from '@/components/search'
import { ThemeSwitch } from '@/components/theme-switch'
import { apiService } from '@/lib/api-service'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Plus } from 'lucide-react'
import { CompaniesTable } from './components/companies-table'
import { CompanyDialog } from './components/company-dialog'
import { useState } from 'react'

export function Companies() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedCompany, setSelectedCompany] = useState<any>(null)
  const queryClient = useQueryClient()

  const { data: companies = [], isLoading, error } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      try {
        const result = await apiService.getCompanies()
        // Log for debugging
        if (import.meta.env.DEV) {
          console.log('Companies data:', result)
        }
        // Handle different response formats
        if (Array.isArray(result)) {
          return result
        }
        if (result?.data && Array.isArray(result.data)) {
          return result.data
        }
        if (result?.companies && Array.isArray(result.companies)) {
          return result.companies
        }
        return []
      } catch (err: any) {
        console.error('Error fetching companies:', err)
        throw err
      }
    },
  })

  const { data: tenants = [] } = useQuery({
    queryKey: ['tenants'],
    queryFn: () => apiService.getTenants(),
  })

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      if (import.meta.env.DEV) {
        console.log('Creating company with data:', data)
      }
      const result = await apiService.createCompany(data)
      if (import.meta.env.DEV) {
        console.log('Company created, response:', result)
      }
      return result
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      toast.success('Company created successfully')
      setIsDialogOpen(false)
    },
    onError: (error: any) => {
      console.error('Create company error:', error)
      const errorMessage =
        error.response?.data?.error?.message ||
        error.response?.data?.message ||
        error.message ||
        'Failed to create company'
      toast.error(errorMessage)
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiService.updateCompany(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      toast.success('Company updated successfully')
      setIsDialogOpen(false)
      setSelectedCompany(null)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update company')
    },
  })

  const handleOpenDialog = (company?: any) => {
    setSelectedCompany(company || null)
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setSelectedCompany(null)
  }

  const handleSubmit = (data: any) => {
    if (selectedCompany) {
      // Remove tenantId from update data (cannot be changed)
      const { tenantId, ...updateData } = data
      updateMutation.mutate({ id: selectedCompany.id, data: updateData })
    } else {
      createMutation.mutate(data)
    }
  }

  if (error) {
    return (
      <>
        <Header fixed>
          <Search />
          <div className='ms-auto flex items-center space-x-4'>
            <ThemeSwitch />
            <ConfigDrawer />
            <ProfileDropdown />
          </div>
        </Header>
        <Main>
          <div className='text-destructive'>
            Error loading companies:{' '}
            {(error as any)?.response?.data?.error?.message ||
              (error as any)?.message ||
              'Unknown error'}
          </div>
          {import.meta.env.DEV && (
            <pre className='mt-4 text-xs'>
              {JSON.stringify(error, null, 2)}
            </pre>
          )}
        </Main>
      </>
    )
  }

  return (
    <>
      <Header fixed>
        <Search />
        <div className='ms-auto flex items-center space-x-4'>
          <ThemeSwitch />
          <ConfigDrawer />
          <ProfileDropdown />
        </div>
      </Header>

      <Main className='flex flex-1 flex-col gap-4 sm:gap-6'>
        <div className='flex flex-wrap items-end justify-between gap-2'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>Companies</h2>
            <p className='text-muted-foreground'>
              Manage your companies and their information here.
            </p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className='mr-2 h-4 w-4' />
            Add Company
          </Button>
        </div>
        <CompaniesTable
          data={companies}
          isLoading={isLoading}
          onEdit={handleOpenDialog}
        />
      </Main>

      <CompanyDialog
        open={isDialogOpen}
        onOpenChange={handleCloseDialog}
        company={selectedCompany}
        tenants={tenants}
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
    </>
  )
}

