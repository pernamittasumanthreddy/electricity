# Security & Role-Based Access Control (RBAC)

## Authentication
- Passwords hashed with Django PBKDF2 validators (`min_length=8`).
- Stateless JWT access & refresh tokens (`djangorestframework-simplejwt`) with automatic rotation and refresh token blacklisting on logout.
- Time-limited UUID `PasswordResetToken` workflow for password recovery.

## Role Matrix
| Capability | USER | ANALYST | ADMIN |
| :--- | :---: | :---: | :---: |
| View Dashboard, Analytics, Reports | Yes | Yes | Yes |
| Upload CSV Datasets & Run Forecasts | Yes | Yes | Yes |
| Create Energy Meters & Activate ML Models | No | Yes | Yes |
| Manage Users, Roles & Admin Summary | No | No | Yes |

## Input & Upload Controls
- CSV uploads enforce `.csv` extension, `20 MB` max payload, and schema verification.
- Django ORM parameterized queries prevent SQL injection across all endpoints.
