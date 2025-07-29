import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Box } from '@mui/material'
import { CustomThemeProvider } from './contexts/ThemeContext'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import ProtectedProfiles from './pages/ProtectedProfiles'
import Threats from './pages/Threats'

function App() {
  return (
    <CustomThemeProvider>
      <Router>
        <Box sx={{ display: 'flex' }}>
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/protected-profiles" element={<ProtectedProfiles />} />
              <Route path="/threats" element={<Threats />} />
            </Routes>
          </Layout>
        </Box>
      </Router>
    </CustomThemeProvider>
  )
}

export default App