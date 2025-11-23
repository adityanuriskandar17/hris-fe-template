import axios, { AxiosError, AxiosInstance } from 'axios'

// Use proxy in development, direct URL in production
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '/api/v1' : 'http://localhost:8081/api/v1')

class ApiService {
  private api: AxiosInstance

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
    })

    // Request interceptor to add auth token
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('accessToken')
        // Only add token if it exists and is not undefined/null/empty
        if (token && token !== 'undefined' && token !== 'null' && token.trim() !== '') {
          config.headers.Authorization = `Bearer ${token}`
        }
        return config
      },
      (error) => Promise.reject(error)
    )

    // Response interceptor to handle token refresh
    this.api.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as any

        if (error.response?.status === 401 && !originalRequest._retry) {
          originalRequest._retry = true

          try {
            const refreshToken = localStorage.getItem('refreshToken')
            if (refreshToken) {
              const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
                refreshToken,
              })

              const { accessToken, refreshToken: newRefreshToken } = response.data
              localStorage.setItem('accessToken', accessToken)
              if (newRefreshToken) {
                localStorage.setItem('refreshToken', newRefreshToken)
              }

              originalRequest.headers.Authorization = `Bearer ${accessToken}`
              return this.api(originalRequest)
            }
          } catch (refreshError) {
            // Refresh failed, redirect to login
            localStorage.removeItem('accessToken')
            localStorage.removeItem('refreshToken')
            window.location.href = '/sign-in'
            return Promise.reject(refreshError)
          }
        }

        return Promise.reject(error)
      }
    )
  }

  // Auth methods
  async login(email: string, password: string) {
    try {
      const response = await this.api.post('/auth/login', { email, password })
      const data = response.data

      // Log response for debugging (only in development)
      if (import.meta.env.DEV) {
        console.log('Login response:', data)
      }

      // Handle different response formats (token or accessToken)
      const token = data.token || data.accessToken || data.data?.token || data.data?.accessToken
      const user = data.user || data.data?.user
      const refreshToken = data.refreshToken || data.data?.refreshToken

      if (!token) {
        // Log the actual response to help debug
        console.error('No token in response. Response data:', data)
        throw new Error(
          `No token received from server. Response: ${JSON.stringify(data)}`
        )
      }

      // Store tokens
      localStorage.setItem('accessToken', token)
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken)
      }

      return { token, user, refreshToken }
    } catch (error: any) {
      // Log error details for debugging
      if (import.meta.env.DEV) {
        console.error('Login error:', error)
        console.error('Error response:', error.response?.data)
      }
      throw error
    }
  }

  async register(data: {
    email: string
    password: string
    firstName: string
    lastName: string
    tenant?: {
      name: string
      email: string
      companyName: string
      domain: string
    }
    tenantId?: string
  }) {
    const response = await this.api.post('/auth/register', data)
    const { token, user } = response.data

    if (token) {
      localStorage.setItem('accessToken', token)
      if (response.data.refreshToken) {
        localStorage.setItem('refreshToken', response.data.refreshToken)
      }
    }

    return { token, user }
  }

  async refreshToken() {
    const refreshToken = localStorage.getItem('refreshToken')
    if (!refreshToken) {
      throw new Error('No refresh token available')
    }

    const response = await this.api.post('/auth/refresh', { refreshToken })
    const { accessToken, refreshToken: newRefreshToken } = response.data

    localStorage.setItem('accessToken', accessToken)
    if (newRefreshToken) {
      localStorage.setItem('refreshToken', newRefreshToken)
    }

    return response.data
  }

  async getProfile() {
    const response = await this.api.get('/auth/profile')
    return response.data
  }

  async getProfileById(id: string) {
    const response = await this.api.get(`/auth/profile/${id}`)
    return response.data
  }

  async updateProfile(data: {
    firstName?: string
    lastName?: string
    email?: string
    bio?: string
    urls?: string[]
  }) {
    const response = await this.api.patch('/auth/profile', data)
    return response.data
  }

  async createEmployeeAccount(data: {
    email: string
    password: string
    firstName: string
    lastName: string
  }) {
    const response = await this.api.post('/auth/employee', data)
    return response.data
  }

  // Tenant methods
  async getTenants() {
    const response = await this.api.get('/tenants')
    return response.data
  }

  async getTenant(id: string) {
    const response = await this.api.get(`/tenants/${id}`)
    return response.data
  }

  async createTenant(data: {
    name: string
    email: string
    companyName: string
    domain: string
  }) {
    const response = await this.api.post('/tenants', data)
    return response.data
  }

  async updateTenant(id: string, data: {
    name?: string
    email?: string
    companyName?: string
    domain?: string
    active?: boolean
  }) {
    const response = await this.api.put(`/tenants/${id}`, data)
    return response.data
  }

  // Subscription methods
  async getSubscriptions() {
    const response = await this.api.get('/subscriptions')
    return response.data
  }

  async getSubscription(id: string) {
    const response = await this.api.get(`/subscriptions/${id}`)
    return response.data
  }

  async getSubscriptionsByTenant(tenantId: string) {
    const response = await this.api.get(`/subscriptions/tenant/${tenantId}`)
    return response.data
  }

  async createSubscription(data: {
    tenantId: string
    planId: string
    billingCycle?: string
    paymentMethod?: string
    startDate: string
    endDate: string
    status?: string
  }) {
    const response = await this.api.post('/subscriptions', data)
    return response.data
  }

  async updateSubscription(id: string, data: {
    tenantId?: string
    planId?: string
    startDate?: string
    endDate?: string
    status?: string
  }) {
    const response = await this.api.put(`/subscriptions/${id}`, data)
    return response.data
  }

  async cancelSubscription(id: string, reason: string) {
    const response = await this.api.post(`/subscriptions/${id}/cancel`, { reason })
    return response.data
  }

  async renewSubscription(id: string, data: {
    billingCycle?: string
    paymentMethod?: string
    months?: number
  }) {
    const response = await this.api.post(`/subscriptions/${id}/renew`, data)
    return response.data
  }

  // Invoice methods
  async getInvoices(params?: {
    status?: string
    page?: number
    limit?: number
  }) {
    const response = await this.api.get('/invoices', { params })
    return response.data
  }

  async getInvoice(id: string) {
    const response = await this.api.get(`/invoices/${id}`)
    return response.data
  }

  async getInvoicesBySubscription(subscriptionId: string) {
    const response = await this.api.get(`/invoices/subscription/${subscriptionId}`)
    return response.data
  }

  async createInvoice(data: {
    subscriptionId: string
    tenantId: string
    invoiceNumber: string
    amount: number
    dueDate: string
    status?: string
  }) {
    const response = await this.api.post('/invoices', data)
    return response.data
  }

  async updateInvoice(id: string, data: {
    subscriptionId?: string
    amount?: number
    dueDate?: string
    status?: string
  }) {
    const response = await this.api.put(`/invoices/${id}`, data)
    return response.data
  }

  async sendInvoice(id: string, email: string) {
    const response = await this.api.post(`/invoices/${id}/send`, { email })
    return response.data
  }

  async payInvoice(id: string, data: {
    paymentMethod: string
    transactionId?: string
    paymentId?: string
  }) {
    const response = await this.api.post(`/invoices/${id}/pay`, data)
    return response.data
  }

  // Master Data - Units
  async getUnits() {
    const response = await this.api.get('/master/units')
    return response.data
  }

  async createUnit(data: { code: string; name: string }) {
    const response = await this.api.post('/master/units', data)
    return response.data
  }

  // Master Data - Positions
  async getPositions() {
    const response = await this.api.get('/master/positions')
    return response.data
  }

  async createPosition(data: {
    companyId: string
    title: string
    description?: string
    level?: string
  }) {
    const response = await this.api.post('/master/positions', data)
    return response.data
  }

  // Master Data - Employees
  async getEmployees() {
    const response = await this.api.get('/master/employees')
    return response.data
  }

  async getEmployee(id: string) {
    const response = await this.api.get(`/master/employees/${id}`)
    return response.data
  }

  async createEmployee(data: {
    employeeCode: string
    fullName: string
    email: string
    unitId: string
    positionId: string
    employmentStatus: 'FULLTIME' | 'PARTTIME' | 'CONTRACT' | 'INTERN'
  }) {
    const response = await this.api.post('/master/employees', data)
    return response.data
  }

  async updateEmployee(id: string, data: {
    employeeCode?: string
    fullName?: string
    email?: string
    unitId?: string
    positionId?: string
  }) {
    const response = await this.api.put(`/master/employees/${id}`, data)
    return response.data
  }

  async deleteEmployee(id: string) {
    const response = await this.api.delete(`/master/employees/${id}`)
    return response.data
  }

  // Company methods
  async getCompanies() {
    const response = await this.api.get('/companies')
    const data = response.data
    
    // Log for debugging
    if (import.meta.env.DEV) {
      console.log('getCompanies response:', data)
    }
    
    // Handle different response formats
    if (Array.isArray(data)) {
      return data
    }
    if (data?.data && Array.isArray(data.data)) {
      return data.data
    }
    if (data?.companies && Array.isArray(data.companies)) {
      return data.companies
    }
    if (data?.items && Array.isArray(data.items)) {
      return data.items
    }
    
    // Return empty array if no valid format found
    return []
  }

  async getCompany(id: string) {
    const response = await this.api.get(`/companies/${id}`)
    return response.data
  }

  async createCompany(data: {
    tenantId: string
    name: string
    registrationNo?: string
    address?: string
    timezone?: string
    currency?: string
  }) {
    const response = await this.api.post('/companies', data)
    return response.data
  }

  async updateCompany(id: string, data: {
    name?: string
    registrationNo?: string
    address?: string
    timezone?: string
    currency?: string
  }) {
    const response = await this.api.patch(`/companies/${id}`, data)
    return response.data
  }

  async getCompanySettings(id: string) {
    const response = await this.api.get(`/companies/${id}/settings`)
    return response.data
  }

  async updateCompanySettings(id: string, data: {
    name?: string
    registrationNo?: string
    address?: string
    timezone?: string
    currency?: string
  }) {
    const response = await this.api.patch(`/companies/${id}/settings`, data)
    return response.data
  }

  async getCompanyLimits(id: string) {
    const response = await this.api.get(`/companies/${id}/limits`)
    return response.data
  }
}

export const apiService = new ApiService()

