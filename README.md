# 🧱 FullStackTemplate

**An authentication-first full-stack application template**

FullStackTemplate provides a reusable React and Django foundation for building
new applications. It includes accounts, notifications, an application shell,
and the development and automation tooling used by Notoli and MacroMapper.

## 🎬 Demo

https://github.com/user-attachments/assets/f1bd21b1-f084-48b4-b3bf-ba9ac0be0b07

[Latest Release](https://github.com/VanillaIceCube/fullstack-template/releases/latest)

## ✨ Features

- Register, sign in, recover a password by email, and manage a profile.
- Add protected pages to the navigation drawer and give each account its own notifications and settings.
- Use the shared settings dialog and calendar in app-specific screens.
- Connect an MCP client through OAuth and revoke its access from the account menu.
- Run React and Django with Docker hot reload, automated tests, security checks, and code review.

## 🔍 Feature Highlights

<details open>
<summary><strong>One Calendar, Three Uses</strong></summary>

Pick a date in the starter calendar. MacroMapper uses the same picker to open a day in the meal diary, and Notoli uses it to set a task deadline.

<a href="https://github.com/user-attachments/assets/b14f767a-11d3-468b-bfdf-3f538855f14f"><img src="https://github.com/user-attachments/assets/b14f767a-11d3-468b-bfdf-3f538855f14f" width="960" alt="Three December calendars side by side in the template component preview, MacroMapper’s meal diary, and Notoli’s Task details dialog."></a>

</details>

<details>
<summary><strong>Settings That Fit the App</strong></summary>

The starter supplies the dialog and saves preferences per account. Notoli adds a Descriptive Tasks switch inside that same dialog.

<a href="https://github.com/user-attachments/assets/88044721-746c-4cd1-8580-842c64b6f6cb"><img src="https://github.com/user-attachments/assets/88044721-746c-4cd1-8580-842c64b6f6cb" width="960" alt="The starter and MacroMapper show their settings dialogs next to Notoli with Descriptive Tasks enabled."></a>

</details>

<details>
<summary><strong>Manage Connected Apps</strong></summary>

Approve a client in each app, then revoke it in the template. The other two accounts keep their own connections.

<a href="https://github.com/user-attachments/assets/a25a77d2-f1d0-49cb-a570-df430b8280b2"><img src="https://github.com/user-attachments/assets/a25a77d2-f1d0-49cb-a570-df430b8280b2" width="960" alt="Field Notebook appears as a separately revocable client in each account menu’s Connected Apps page."></a>

</details>

## 🚀 Tech Stack

- **Frontend:** React, Vite, and Material UI.
- **Backend:** Django REST Framework and JWT authentication.
- **Development and Hosting:** Docker, Nginx, and GitHub Actions.

## 📚 Documentation

- **[Architecture](docs/ARCHITECTURE.md):** See how the components fit together.
- **[Agent guide](AGENTS.md):** Follow the working agreements.
- **[Backend](backend/README.md):** Explore the APIs.
- **[MCP](backend/apps/mcp/README.md):** Explore the tools and permissions.
- **[Frontend](frontend/README.md):** Build and test the UI.
- **[Deployment](deploy/README.md):** Run Docker locally and review the release example.
- **[Tickets](docs/TICKETS.md):** Write and update tickets.
- **[Setup](docs/SETUP.md):** Configure the repository.
- **[Workflows](docs/WORKFLOWS.md):** Follow the pipelines.
- **[Maintenance](docs/MAINTENANCE.md):** Maintain the automation.
- **[Changelog](CHANGELOG.md):** See what changed.

## 📜 License

[Modified MIT License (Non-Commercial Use Only)](LICENSE.md).
Commercial use requires separate permission from the copyright holder.
