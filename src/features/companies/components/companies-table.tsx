import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from '@tanstack/react-table'
import { useState } from 'react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { DataTablePagination } from '@/components/data-table'
import { Pencil, Trash2 } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiService } from '@/lib/api-service'
import { toast } from 'sonner'

type Company = {
  id: string
  name: string
  registrationNo?: string
  address?: string
  timezone?: string
  currency?: string
  tenantId?: string
}

type CompaniesTableProps = {
  data: Company[]
  isLoading: boolean
  onEdit: (company: Company) => void
}

export function CompaniesTable({ data, isLoading, onEdit }: CompaniesTableProps) {
  const [sorting, setSorting] = useState<SortingState>([])
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [companyToDelete, setCompanyToDelete] = useState<Company | null>(null)
  const queryClient = useQueryClient()

  // Debug: Log data received
  if (import.meta.env.DEV) {
    console.log('CompaniesTable - data received:', data)
    console.log('CompaniesTable - data length:', data?.length)
    console.log('CompaniesTable - isLoading:', isLoading)
  }

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiService.updateCompany(id, { active: false }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['companies'] })
      toast.success('Company deactivated successfully')
      setDeleteDialogOpen(false)
      setCompanyToDelete(null)
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.error?.message || 'Failed to deactivate company')
    },
  })

  const columns: ColumnDef<Company>[] = [
    {
      accessorKey: 'name',
      header: 'Company Name',
      cell: ({ row }) => <div className='font-medium'>{row.getValue('name')}</div>,
    },
    {
      accessorKey: 'registrationNo',
      header: 'Registration No',
    },
    {
      accessorKey: 'address',
      header: 'Address',
    },
    {
      accessorKey: 'timezone',
      header: 'Timezone',
    },
    {
      accessorKey: 'currency',
      header: 'Currency',
    },
    {
      id: 'actions',
      cell: ({ row }) => {
        const company = row.original
        return (
          <div className='flex items-center gap-2'>
            <Button variant='ghost' size='sm' onClick={() => onEdit(company)}>
              <Pencil className='h-4 w-4' />
            </Button>
            <Button
              variant='ghost'
              size='sm'
              onClick={() => {
                setCompanyToDelete(company)
                setDeleteDialogOpen(true)
              }}
            >
              <Trash2 className='h-4 w-4 text-destructive' />
            </Button>
          </div>
        )
      },
    },
  ]

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onSortingChange: setSorting,
    state: {
      sorting,
    },
  })

  if (isLoading) {
    return <div className='text-center py-8'>Loading companies...</div>
  }

  return (
    <>
      <div className='rounded-md border'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder
                      ? null
                      : flexRender(header.column.columnDef.header, header.getContext())}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && 'selected'}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className='h-24 text-center'>
                  No companies found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <DataTablePagination table={table} />

      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Company?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to deactivate {companyToDelete?.name}? This action can be
              reversed later.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => companyToDelete && deleteMutation.mutate(companyToDelete.id)}
              className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
            >
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}

