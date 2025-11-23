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
import { EmployeesTable } from './components/employees-table'
import { EmployeeDialog } from './components/employee-dialog'
import { useState } from 'react'

export function Employees() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null)
  const queryClient = useQueryClient()

  const { data: employees = [], isLoading, error } = useQuery({
    queryKey: ['employees'],
    queryFn: () => apiService.getEmployees(),
  })

  const { data: units = [] } = useQuery({
    queryKey: ['units'],
    queryFn: () => apiService.getUnits(),
  })

  const { data: positions = [] } = useQuery({
    queryKey: ['positions'],
    queryFn: () => apiService.getPositions(),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => apiService.createEmployee(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      toast.success('Employee created successfully')
      setIsDialogOpen(false)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error?.message || 'Failed to create employee')
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) =>
      apiService.updateEmployee(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employees'] })
      toast.success('Employee updated successfully')
      setIsDialogOpen(false)
      setSelectedEmployee(null)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error?.message || 'Failed to update employee')
    },
  })

  const handleOpenDialog = (employee?: any) => {
    setSelectedEmployee(employee || null)
    setIsDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setIsDialogOpen(false)
    setSelectedEmployee(null)
  }

  const handleSubmit = (data: any) => {
    if (selectedEmployee) {
      updateMutation.mutate({ id: selectedEmployee.id, data })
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
          <div className='text-destructive'>Error loading employees</div>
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
            <h2 className='text-2xl font-bold tracking-tight'>Employees</h2>
            <p className='text-muted-foreground'>
              Manage your employees and their information here.
            </p>
          </div>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className='mr-2 h-4 w-4' />
            Add Employee
          </Button>
        </div>
        <EmployeesTable
          data={employees}
          isLoading={isLoading}
          onEdit={handleOpenDialog}
        />
      </Main>

      <EmployeeDialog
        open={isDialogOpen}
        onOpenChange={handleCloseDialog}
        employee={selectedEmployee}
        units={units}
        positions={positions}
        onSubmit={handleSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />
    </>
  )
}

