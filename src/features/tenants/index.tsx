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
import { TenantsTable } from './components/tenants-table'
import { TenantDialog } from './components/tenant-dialog'
import { useState } from 'react'

export function Tenants() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedTenant, setSelectedTenant] = useState<any>(null)
  const queryClient = useQueryClient()

  const { data: tenants = [], isLoading, error } = useQuery({
    queryKey: ['tenants'],
    queryFn: () => apiService.getTenants(),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => apiService.createTenant(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
      toast.success('Tenant created successfully')
      setIsDialogOpen(false)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create tenant')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiService.updateTenant(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] })
      toast.success('Tenant updated successfully')
      setIsDialogOpen(false)
      setSelectedTenant(null)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update tenant')
    },
  })

  const handleOpenDialog = (tenant?: any) => {
    setSelectedTenant(tenant || null)
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setSelectedTenant(null)
  }

  const handleSubmit = (data: any) => {
    if (selectedTenant) {
      updateMutation.mutate({ id: selectedTenant.id, data })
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
          <div className='text-destructive'>Error loading tenants</div>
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
            <h2 className='text-2xl font-bold tracking-tight'>Tenants</h2>
            <p className='text-muted-foreground'>
              Manage your tenants and their information here.
            </p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className='mr-2 h-4 w-4' />
            Add Tenant
          </Button>
        </div>
        <TenantsTable
          data={tenants}
          isLoading={isLoading}
          onEdit={handleOpenDialog}
        />
      </Main>

      <TenantDialog
        open={isDialogOpen}
        onOpenChange={handleCloseDialog}
        tenant={selectedTenant}
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
    </>
  )
}

