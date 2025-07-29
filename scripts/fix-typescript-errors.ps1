# Script para corregir todos los errores de TypeScript de una vez
Write-Host "🔧 Corrigiendo errores de TypeScript..." -ForegroundColor Cyan

# 1. Corregir FacebookErrorDemo.tsx
Write-Host "📝 Corrigiendo FacebookErrorDemo.tsx..." -ForegroundColor Yellow
$facebookDemo = Get-Content "frontend/src/components/FacebookErrorDemo.tsx" -Raw

# Comentar el import no utilizado
$facebookDemo = $facebookDemo -replace "import \{ updateResultStatus \} from '../services/resultStatusService'", "// import { updateResultStatus } from '../services/resultStatusService' // Commented out for demo"

# Cambiar severity="tip" a severity="info"
$facebookDemo = $facebookDemo -replace 'severity="tip"', 'severity="info"'

$facebookDemo | Set-Content "frontend/src/components/FacebookErrorDemo.tsx"
Write-Host "✅ FacebookErrorDemo.tsx corregido" -ForegroundColor Green

# 2. Corregir FailedResultsAnalyzer.tsx
Write-Host "📝 Corrigiendo FailedResultsAnalyzer.tsx..." -ForegroundColor Yellow
$failedAnalyzer = Get-Content "frontend/src/components/FailedResultsAnalyzer.tsx" -Raw

# Remover imports no utilizados
$failedAnalyzer = $failedAnalyzer -replace "  Table,\r?\n", ""
$failedAnalyzer = $failedAnalyzer -replace "  TableBody,\r?\n", ""
$failedAnalyzer = $failedAnalyzer -replace "  TableCell,\r?\n", ""
$failedAnalyzer = $failedAnalyzer -replace "  TableContainer,\r?\n", ""
$failedAnalyzer = $failedAnalyzer -replace "  TableHead,\r?\n", ""
$failedAnalyzer = $failedAnalyzer -replace "  TableRow,\r?\n", ""
$failedAnalyzer = $failedAnalyzer -replace "  IconButton,\r?\n", ""
$failedAnalyzer = $failedAnalyzer -replace "  Tooltip,\r?\n", ""

# Cambiar parámetros no utilizados
$failedAnalyzer = $failedAnalyzer -replace "  threatId,\r?\n  protectedProfileId,", "  threatId: _threatId,`n  protectedProfileId: _protectedProfileId,"

# Remover index no utilizado en map
$failedAnalyzer = $failedAnalyzer -replace "\.map\(\(item, index\) =>", ".map((item) =>"

$failedAnalyzer | Set-Content "frontend/src/components/FailedResultsAnalyzer.tsx"
Write-Host "✅ FailedResultsAnalyzer.tsx corregido" -ForegroundColor Green

# 3. Corregir ResultStatusManager.tsx
Write-Host "📝 Corrigiendo ResultStatusManager.tsx..." -ForegroundColor Yellow
$resultManager = Get-Content "frontend/src/components/ResultStatusManager.tsx" -Raw

# Remover imports no utilizados
$resultManager = $resultManager -replace "  FormControlLabel,\r?\n", ""
$resultManager = $resultManager -replace "  Paper,\r?\n", ""
$resultManager = $resultManager -replace "  Launch,\r?\n", ""
$resultManager = $resultManager -replace "  Delete,\r?\n", ""

# Cambiar BulkActions por Edit
$resultManager = $resultManager -replace "  BulkActions,", "  Edit as BulkEdit,"
$resultManager = $resultManager -replace "<BulkActions />", "<BulkEdit />"

$resultManager | Set-Content "frontend/src/components/ResultStatusManager.tsx"
Write-Host "✅ ResultStatusManager.tsx corregido" -ForegroundColor Green

# 4. Corregir StateCaptureManager.tsx
Write-Host "📝 Corrigiendo StateCaptureManager.tsx..." -ForegroundColor Yellow
$stateManager = Get-Content "frontend/src/components/StateCaptureManager.tsx" -Raw

# Remover import Edit no utilizado
$stateManager = $stateManager -replace "  Edit,\r?\n", ""

$stateManager | Set-Content "frontend/src/components/StateCaptureManager.tsx"
Write-Host "✅ StateCaptureManager.tsx corregido" -ForegroundColor Green

Write-Host "🎉 Todos los errores de TypeScript corregidos!" -ForegroundColor Green
Write-Host "📋 Archivos modificados:" -ForegroundColor Cyan
Write-Host "  - frontend/src/components/FacebookErrorDemo.tsx" -ForegroundColor White
Write-Host "  - frontend/src/components/FailedResultsAnalyzer.tsx" -ForegroundColor White
Write-Host "  - frontend/src/components/ResultStatusManager.tsx" -ForegroundColor White
Write-Host "  - frontend/src/components/StateCaptureManager.tsx" -ForegroundColor White

Write-Host "`n🚀 Ahora ejecuta: .\rebuild-frontend.ps1" -ForegroundColor Green