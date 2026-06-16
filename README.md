# Fault Management System - Frontend

This is a Bootstrap-based frontend implementation of the Admin Module screens shown in the screenshots.

## How to run

1. Extract the zip file.
2. Open `index.html` in a browser.
3. Login with:
   - Username: `ADMIN`
   - Password: `ADMIN`

The demo uses browser `localStorage` for sample users, session state, role changes, user deactivation and password changes. No backend or database is included.

## Implemented screens

- US01 Login
- US02 Admin Home Page
- US03 User Details with pagination
- US04 Add User with frontend validation
- US05 Change User Role with confirmation
- US06 Delete/Deactivate User with confirmation
- US07 Report page with CSS donut chart
- US08 Logout with success message
- US09 Change Password with current password check, new password validation, retype password match and captcha

## Password validation

New passwords must include:

- Uppercase letter
- Lowercase letter
- Number
- One of these special characters: `@ # $ % & * ! ^`

Length quality:

- 0-3 characters: Not accepted
- 4-6 characters: Weak
- 7-8 characters: Medium
- More than 8 characters: Strong

## Notes

Bootstrap is loaded through CDN links in `index.html`, so an internet connection is needed for Bootstrap styling and modal behavior unless you download Bootstrap locally and update the links.
