$s = Read-Host -AsSecureString 'Вставьте ключ OpenRouter (начинается с sk-or-) и нажмите Enter. Символы не отображаются, так и задумано'
$b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
$k = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b).Trim()
[Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b)
if (-not $k.StartsWith('sk-or-')) { Write-Host 'Похоже, это не ключ OpenRouter: он начинается с sk-or-. Запустите команду ещё раз.'; exit 1 }
[IO.File]::WriteAllText((Join-Path $PSScriptRoot '..\.env'), "OPENROUTER_API_KEY=$k`n")
Write-Host 'Готово: ключ сохранён в файл .env. Можно вернуться в чат.'
