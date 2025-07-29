import React, { createContext, useContext, useState, ReactNode } from 'react'
import {
  Snackbar,
  Alert,
  AlertColor,
  Slide,
  SlideProps,
} from '@mui/material'

interface Notification {
  id: string
  message: string
  severity: AlertColor
  duration?: number
}

interface NotificationContextType {
  showNotification: (message: string, severity?: AlertColor, duration?: number) => void
  showSuccess: (message: string, duration?: number) => void
  showError: (message: string, duration?: number) => void
  showWarning: (message: string, duration?: number) => void
  showInfo: (message: string, duration?: number) => void
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined)

export const useNotification = () => {
  const context = useContext(NotificationContext)
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider')
  }
  return context
}

function SlideTransition(props: SlideProps) {
  return <Slide {...props} direction="up" />
}

interface NotificationProviderProps {
  children: ReactNode
}

export const NotificationProvider: React.FC<NotificationProviderProps> = ({ children }) => {
  const [notifications, setNotifications] = useState<Notification[]>([])

  const showNotification = (
    message: string,
    severity: AlertColor = 'info',
    duration: number = 4000
  ) => {
    const id = Date.now().toString()
    const notification: Notification = {
      id,
      message,
      severity,
      duration,
    }

    setNotifications(prev => [...prev, notification])

    // Auto remove notification
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id))
    }, duration)
  }

  const showSuccess = (message: string, duration?: number) => {
    showNotification(message, 'success', duration)
  }

  const showError = (message: string, duration?: number) => {
    showNotification(message, 'error', duration || 6000) // Errors stay longer
  }

  const showWarning = (message: string, duration?: number) => {
    showNotification(message, 'warning', duration)
  }

  const showInfo = (message: string, duration?: number) => {
    showNotification(message, 'info', duration)
  }

  const handleClose = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }

  const contextValue: NotificationContextType = {
    showNotification,
    showSuccess,
    showError,
    showWarning,
    showInfo,
  }

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      
      {/* Render notifications */}
      {notifications.map((notification, index) => (
        <Snackbar
          key={notification.id}
          open={true}
          autoHideDuration={notification.duration}
          onClose={() => handleClose(notification.id)}
          TransitionComponent={SlideTransition}
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          sx={{
            bottom: { xs: 16 + index * 70, sm: 16 + index * 70 },
          }}
        >
          <Alert
            onClose={() => handleClose(notification.id)}
            severity={notification.severity}
            variant="filled"
            sx={{ width: '100%' }}
          >
            {notification.message}
          </Alert>
        </Snackbar>
      ))}
    </NotificationContext.Provider>
  )
}