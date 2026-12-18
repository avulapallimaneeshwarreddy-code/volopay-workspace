# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: hercules.spec.ts >> home request box prefills the new request and runs extraction
- Location: tests/e2e/hercules.spec.ts:24:1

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
          - /url: ""
        - navigation "Primary" [ref=e8]:
          - link "Home" [ref=e9] [cursor=pointer]:
            - /url: ""
          - link "Library" [ref=e10] [cursor=pointer]:
            - /url: library/product
          - link "Outreach" [ref=e11] [cursor=pointer]:
            - /url: requests
          - link "Contacts" [ref=e12] [cursor=pointer]:
            - /url: contacts
          - link "Settings (Admin)" [ref=e14] [cursor=pointer]:
            - /url: admin
        - generic [ref=e16]:
          - text: Acting as
          - combobox "Acting as" [ref=e17]:
            - option "Product user" [selected]
            - option "Regular user (sales)"
            - option "Leadership admin"
            - option "Design team"
    - main [ref=e18]:
      - generic [ref=e19]:
        - heading "Reach the right people, faster." [level=1] [ref=e20]
        - paragraph [ref=e21]: Signed in as product@volopay.test
      - heading "Overview" [level=2] [ref=e22]
      - generic [ref=e23]:
        - generic [ref=e24]:
          - generic [ref=e25]:
            - text: Who do you need to reach, and why?
            - textbox "Who do you need to reach, and why?" [active] [ref=e26]:
              - /placeholder: e.g. We need a commercial card network route in India for AP > Cards
              - text: Issuing APIs and sandbox for commercial cards in India
          - button "Find the right people" [disabled] [ref=e28]
        - generic [ref=e29]:
          - heading "Getting started" [level=2] [ref=e30]
          - status [ref=e31]: Loading...
        - generic [ref=e33]:
          - heading "Recent requests" [level=2] [ref=e34]
          - link "All outreach" [ref=e35] [cursor=pointer]:
            - /url: requests
  - alert [ref=e36]
```