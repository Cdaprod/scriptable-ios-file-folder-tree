<!-- cdaprod:branding:start -->
<p align="center">
  <img src="https://raw.githubusercontent.com/Cdaprod/Cdaprod/main/assets/branding/logo.svg#gh-light-mode-only" alt="Cdaprod/" width="80%">
  <img src="https://raw.githubusercontent.com/Cdaprod/Cdaprod/main/assets/branding/logo-dark.svg#gh-dark-mode-only" alt="Cdaprod/" width="80%">
</p>
<!-- cdaprod:branding:end -->

# scriptable-ios-file-folder-tree

A Scriptable iOS script that lets you select a folder and explore its contents as an interactive filesystem tree directly on iOS.

This project is designed for people who live inside the Files app, work with large media or code directories, and want fast visibility without exporting data to a desktop.

---

## Features

- Select any folder from Files / iCloud Drive / On My iPhone
- Recursively renders the directory structure as a tree
- Live filtering of results by file extension
- Toggle visibility of dotfiles (hidden files)
- Scrollable, readable tree output suitable for large directories
- Designed to be memory-safe for real-world folder sizes

---

## How It Works

The script uses Scriptable’s FileManager APIs to:

- Prompt for a folder selection
- Traverse the directory structure recursively
- Render a structured tree view of folders and files
- Apply filters dynamically without re-scanning the filesystem

The result is a fast, inspectable snapshot of a directory tree that feels closer to a terminal-style `tree` command -- but native to iOS.

---

## Recommended Execution Method

Personally, I execute this script through **Shortcuts iOS** using the **"Run Scriptable"** action, configured to:

- **Run in Scriptable app** (not inline)

This is important to avoid memory pressure and execution limits imposed by the Shortcuts runtime itself. Running inside the Scriptable app provides better stability for larger directory trees.

---

## Use Cases

- Inspecting ingest folders before processing media
- Auditing project directory structures on iPad or iPhone
- Quickly verifying file organization without opening a laptop
- Pairing with other Scriptable or Shortcuts-based automation workflows

---

## Stay Connected

<div align="center">
  <p>
    <a href="https://youtube.com/@Cdaprod"><img src="https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white" alt="YouTube" /></a>
    <a href="https://twitter.com/cdasmktcda"><img src="https://img.shields.io/badge/Twitter-1DA1F2?style=for-the-badge&logo=twitter&logoColor=white" alt="Twitter" /></a>
    <a href="https://www.linkedin.com/in/cdasmkt"><img src="https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white" alt="LinkedIn" /></a>
    <a href="https://github.com/Cdaprod"><img src="https://img.shields.io/badge/GitHub-100000?style=for-the-badge&logo=github&logoColor=white" alt="GitHub" /></a>
    <a href="https://blog.min.io/author/david-cannan"><img src="https://img.shields.io/badge/Blog-FF5722?style=for-the-badge&logo=blogger&logoColor=white" alt="Blog" /></a>
  </p>
</div>

---

## License

This project is licensed under the MIT License - see the LICENSES.md notice for bundled dependencies.

---

<div align="center">
  <p>
    <img src="https://hits.seeyoufarm.com/api/count/incr/badge.svg?url=https%3A%2F%2Fgithub.com%2FCdaprod%2FThatDAMToolbox&count_bg=%230051FF&title_bg=%23000000&icon=github.svg&icon_color=%23FFFFFF&title=Visits&edge_flat=false" alt="Repository visitors" />
  </p>
  <p><strong>Built with ❤️ by <a href="https://github.com/Cdaprod">David Cannan</a></strong><br/>Transforming how we discover, process, and manage digital media through AI.</p>
</div>