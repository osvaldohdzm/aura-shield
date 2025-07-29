import React, { useState, createContext, useContext } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import {
  AppBar,
  Toolbar,
  Typography,
  Box,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  IconButton,
  Divider,
  Badge,
  Chip,
  useMediaQuery,
  Switch,
  FormControlLabel,
} from '@mui/material'
import {
  Shield as ShieldIcon,
  Menu as MenuIcon,
  Dashboard as DashboardIcon,
  CheckCircle as CheckCircleIcon,
  Archive as ArchiveIcon,
  FilterList as FilterListIcon,
  Security as SecurityIcon,
  Warning as WarningIcon,
  DarkMode as DarkModeIcon,
  LightMode as LightModeIcon,
} from '@mui/icons-material'
import { useTheme } from '../contexts/ThemeContext'

interface LayoutProps {
  children: React.ReactNode
}

interface LayoutContextType {
  categoryFilter: string | null
  setCategoryFilter: (filter: string | null) => void
  profileCounts: {
    total: number
    active_a: number
    active_b: number
    archived: number
  }
  setProfileCounts: (counts: any) => void
}

const LayoutContext = createContext<LayoutContextType | undefined>(undefined)

export const useLayout = () => {
  const context = useContext(LayoutContext)
  if (!context) {
    throw new Error('useLayout must be used within a Layout component')
  }
  return context
}

const drawerWidth = 280

const Layout: React.FC<LayoutProps> = ({ children }) => {
  const { isDarkMode, toggleTheme, theme } = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const navigate = useNavigate()
  const location = useLocation()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null)
  const [profileCounts, setProfileCounts] = useState({
    total: 0,
    active_a: 0,
    active_b: 0,
    archived: 0,
  })

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen)
  }

  const handleCategoryFilter = (filter: string | null) => {
    setCategoryFilter(filter)
    if (isMobile) {
      setMobileOpen(false)
    }
  }

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Infiltered':
        return 'success'
      case 'Impostor':
        return 'primary'
      case 'Archived':
        return 'default'
      default:
        return 'default'
    }
  }

  const drawer = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Toolbar>
        <Box display="flex" alignItems="center" gap={1}>
          <ShieldIcon color="primary" />
          <Typography variant="h6" noWrap component="div">
            Aura Shield
          </Typography>
        </Box>
      </Toolbar>
      <Divider />

      {/* Theme Toggle */}
      <Box sx={{ p: 2 }}>
        <FormControlLabel
          control={
            <Switch
              checked={isDarkMode}
              onChange={toggleTheme}
              icon={<LightModeIcon />}
              checkedIcon={<DarkModeIcon />}
            />
          }
          label={isDarkMode ? 'Dark Mode' : 'Light Mode'}
        />
      </Box>
      <Divider />

      {/* Navigation */}
      <List>
        <ListItem disablePadding>
          <ListItemButton 
            selected={location.pathname === '/' || location.pathname === '/dashboard'}
            onClick={() => navigate('/dashboard')}
          >
            <ListItemIcon>
              <DashboardIcon />
            </ListItemIcon>
            <ListItemText primary="Dashboard" />
          </ListItemButton>
        </ListItem>
        
        <ListItem disablePadding>
          <ListItemButton 
            selected={location.pathname === '/protected-profiles'}
            onClick={() => navigate('/protected-profiles')}
          >
            <ListItemIcon>
              <SecurityIcon />
            </ListItemIcon>
            <ListItemText primary="Perfiles Protegidos" />
          </ListItemButton>
        </ListItem>
        
        <ListItem disablePadding>
          <ListItemButton 
            selected={location.pathname === '/threats'}
            onClick={() => navigate('/threats')}
          >
            <ListItemIcon>
              <WarningIcon />
            </ListItemIcon>
            <ListItemText primary="Amenazas Reputacionales" />
          </ListItemButton>
        </ListItem>
      </List>

      <Divider />

      {/* Category Filters */}
      <Box sx={{ p: 2 }}>
        <Box display="flex" alignItems="center" gap={1} mb={2}>
          <FilterListIcon color="action" />
          <Typography variant="subtitle2" color="text.secondary">
            Filter by Category
          </Typography>
        </Box>

        <List dense>
          <ListItem disablePadding>
            <ListItemButton
              selected={categoryFilter === null}
              onClick={() => handleCategoryFilter(null)}
              sx={{ borderRadius: 1, mb: 0.5 }}
            >
              <ListItemIcon>
                <DashboardIcon />
              </ListItemIcon>
              <ListItemText primary="All Profiles" />
              <Badge badgeContent={profileCounts.total} color="default" />
            </ListItemButton>
          </ListItem>

          <ListItem disablePadding>
            <ListItemButton
              selected={categoryFilter === 'Infiltered'}
              onClick={() => handleCategoryFilter('Infiltered')}
              sx={{ borderRadius: 1, mb: 0.5 }}
            >
              <ListItemIcon>
                <CheckCircleIcon color="success" />
              </ListItemIcon>
              <ListItemText primary="Infiltered" />
              <Badge badgeContent={profileCounts.active_a} color="success" />
            </ListItemButton>
          </ListItem>

          <ListItem disablePadding>
            <ListItemButton
              selected={categoryFilter === 'Impostor'}
              onClick={() => handleCategoryFilter('Impostor')}
              sx={{ borderRadius: 1, mb: 0.5 }}
            >
              <ListItemIcon>
                <CheckCircleIcon color="primary" />
              </ListItemIcon>
              <ListItemText primary="Impostor" />
              <Badge badgeContent={profileCounts.active_b} color="primary" />
            </ListItemButton>
          </ListItem>

          <ListItem disablePadding>
            <ListItemButton
              selected={categoryFilter === 'Archived'}
              onClick={() => handleCategoryFilter('Archived')}
              sx={{ borderRadius: 1, mb: 0.5 }}
            >
              <ListItemIcon>
                <ArchiveIcon />
              </ListItemIcon>
              <ListItemText primary="Archived" />
              <Badge badgeContent={profileCounts.archived} color="default" />
            </ListItemButton>
          </ListItem>
        </List>

        {categoryFilter && (
          <Box mt={2}>
            <Chip
              label={`Filtered: ${categoryFilter.replace('_', ' ')}`}
              color={getCategoryColor(categoryFilter) as any}
              onDelete={() => handleCategoryFilter(null)}
              size="small"
            />
          </Box>
        )}
      </Box>

      <Divider />

      {/* Footer Info */}
      <Box sx={{ p: 2, mt: 'auto' }}>
        <Typography variant="caption" color="text.secondary">
          Sock Puppet Profile Manager
        </Typography>
        <br />
        <Typography variant="caption" color="text.secondary">
          For Pentesting & OSINT
        </Typography>
      </Box>
    </Box>
  )

  const contextValue: LayoutContextType = {
    categoryFilter,
    setCategoryFilter: handleCategoryFilter,
    profileCounts,
    setProfileCounts,
  }

  return (
    <LayoutContext.Provider value={contextValue}>
      <Box sx={{ display: 'flex' }}>
        {/* AppBar */}
        <AppBar
          position="fixed"
          sx={{
            width: { md: `calc(100% - ${drawerWidth}px)` },
            ml: { md: `${drawerWidth}px` },
          }}
        >
          <Toolbar>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { md: 'none' } }}
            >
              <MenuIcon />
            </IconButton>
            <ShieldIcon sx={{ mr: 2, display: { md: 'none' } }} />
            <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1 }}>
              Profile Dashboard
            </Typography>
            {categoryFilter && (
              <Chip
                label={categoryFilter.replace('_', ' ')}
                color={getCategoryColor(categoryFilter) as any}
                size="small"
                onDelete={() => handleCategoryFilter(null)}
              />
            )}
          </Toolbar>
        </AppBar>

        {/* Navigation Drawer */}
        <Box
          component="nav"
          sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
        >
          {/* Mobile drawer */}
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={handleDrawerToggle}
            ModalProps={{
              keepMounted: true, // Better open performance on mobile.
            }}
            sx={{
              display: { xs: 'block', md: 'none' },
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: drawerWidth,
              },
            }}
          >
            {drawer}
          </Drawer>

          {/* Desktop drawer */}
          <Drawer
            variant="permanent"
            sx={{
              display: { xs: 'none', md: 'block' },
              '& .MuiDrawer-paper': {
                boxSizing: 'border-box',
                width: drawerWidth,
              },
            }}
            open
          >
            {drawer}
          </Drawer>
        </Box>

        {/* Main content */}
        <Box
          component="main"
          sx={{
            flexGrow: 1,
            p: 3,
            width: { md: `calc(100% - ${drawerWidth}px)` },
            mt: { xs: 8, md: 8 }, // Account for AppBar height
          }}
        >
          {children}
        </Box>
      </Box>
    </LayoutContext.Provider>
  )
}

export default Layout