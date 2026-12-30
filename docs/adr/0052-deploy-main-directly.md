# 0052 Deploy main directly to Azure

Accepted. Amends the delivery steps in [0043](0043-static-files-on-azure-static-web-apps.md).

The repository owner wants to publish directly from main. A push to main starts the Azure
Static Web Apps deployment. Pull requests are optional. GitHub Actions runs no other jobs.
The deployment builds the app once, stamps the service worker and uploads the build using
the existing Azure identity. A failed build stops the upload.

Local checks are optional. A regression that compiles can reach riders without review or
testing. To undo a release, revert the change and push the revert to main.
