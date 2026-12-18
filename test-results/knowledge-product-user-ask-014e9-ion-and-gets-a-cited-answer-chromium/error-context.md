# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: knowledge.spec.ts >> product user asks a question and gets a cited answer
- Location: tests/e2e/knowledge.spec.ts:6:1

# Error details

```
Test timeout of 60000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - link "Skip to content" [ref=e3] [cursor=pointer]:
      - /url: "#main"
    - banner [ref=e4]:
      - generic [ref=e5]:
        - link "Hercules" [ref=e6] [cursor=pointer]:
          - /url: /
        - navigation "Primary" [ref=e8]:
          - link "Home" [ref=e9] [cursor=pointer]:
            - /url: /
          - link "Library" [ref=e10] [cursor=pointer]:
            - /url: /library/product
          - link "Outreach" [ref=e11] [cursor=pointer]:
            - /url: /requests
          - link "Contacts" [ref=e12] [cursor=pointer]:
            - /url: /contacts
          - link "Settings (Admin)" [ref=e14] [cursor=pointer]:
            - /url: /admin
        - generic [ref=e16]:
          - text: Acting as
          - combobox "Acting as" [ref=e17]:
            - option "Product user" [selected]
            - option "Regular user (sales)"
            - option "Leadership admin"
            - option "Design team"
    - main [ref=e18]:
      - navigation "Library sections" [ref=e19]:
        - link "Product Hub" [ref=e20] [cursor=pointer]:
          - /url: /library/product
        - link "Design Library" [ref=e21] [cursor=pointer]:
          - /url: /library/design
        - link "Ask Hercules" [ref=e22] [cursor=pointer]:
          - /url: ""
        - link "Deck Builder" [ref=e23] [cursor=pointer]:
          - /url: /builder
      - generic [ref=e25]:
        - heading "Ask Hercules" [level=1] [ref=e26]
        - paragraph [ref=e27]: Questions answered from your team's documents, with citations.
      - generic [ref=e30]:
        - generic [ref=e31]:
          - text: Ask a question
          - textbox "Ask a question" [active] [required] [ref=e32]: What is the card controls roadmap status?
          - paragraph [ref=e33]: Answers cite only documents you can access.
        - generic [ref=e34]:
          - text: Library
          - combobox "Library" [ref=e35]:
            - option "All accessible libraries" [selected]
            - option "product"
            - option "design"
            - option "leadership"
            - option "engineering"
            - option "sales"
            - option "partnerships"
        - button "Ask" [disabled] [ref=e37]
  - alert [ref=e38]
```