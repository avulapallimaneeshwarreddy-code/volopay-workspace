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
        - generic [ref=e7]:
          - text: Acting as
          - combobox "Acting as Acting as" [ref=e8]:
            - option "Product user" [selected]
            - option "Regular user (sales)"
            - option "Leadership admin"
            - option "Design team"
      - navigation "Primary" [ref=e10]:
        - generic [ref=e11]:
          - paragraph [ref=e12]: Workspace
          - link "Home" [ref=e13] [cursor=pointer]:
            - /url: /
        - generic [ref=e14]:
          - paragraph [ref=e15]: Outreach
          - link "Requests" [ref=e16] [cursor=pointer]:
            - /url: /requests
          - link "Mail" [ref=e17] [cursor=pointer]:
            - /url: /mail
        - generic [ref=e18]:
          - paragraph [ref=e19]: Knowledge
          - link "Library" [ref=e20] [cursor=pointer]:
            - /url: /library/product
        - link "Settings" [ref=e22] [cursor=pointer]:
          - /url: /admin
    - generic [ref=e23]:
      - complementary [ref=e24]:
        - link "Hercules" [ref=e25] [cursor=pointer]:
          - /url: /
        - navigation "Primary" [ref=e27]:
          - generic [ref=e28]:
            - paragraph [ref=e29]: Workspace
            - link "Home" [ref=e30] [cursor=pointer]:
              - /url: /
          - generic [ref=e31]:
            - paragraph [ref=e32]: Outreach
            - link "Requests" [ref=e33] [cursor=pointer]:
              - /url: /requests
            - link "Mail" [ref=e34] [cursor=pointer]:
              - /url: /mail
          - generic [ref=e35]:
            - paragraph [ref=e36]: Knowledge
            - link "Library" [ref=e37] [cursor=pointer]:
              - /url: /library/product
          - link "Settings" [ref=e39] [cursor=pointer]:
            - /url: /admin
        - generic [ref=e40]:
          - text: "Test mode: email goes to a test sink"
          - generic [ref=e41]:
            - text: Acting as
            - combobox [ref=e42]:
              - option "Product user" [selected]
              - option "Regular user (sales)"
              - option "Leadership admin"
              - option "Design team"
      - main [ref=e43]:
        - navigation "Library sections" [ref=e44]:
          - link "Product Hub" [ref=e45] [cursor=pointer]:
            - /url: /library/product
          - link "Design Library" [ref=e46] [cursor=pointer]:
            - /url: /library/design
          - link "Ask Hercules" [ref=e47] [cursor=pointer]:
            - /url: ""
          - link "Deck Builder" [ref=e48] [cursor=pointer]:
            - /url: /builder
        - generic [ref=e50]:
          - heading "Ask Hercules" [level=1] [ref=e51]
          - paragraph [ref=e52]: Questions answered from your team's documents, with citations.
        - generic [ref=e55]:
          - generic [ref=e56]:
            - text: Ask a question
            - textbox "Ask a question" [active] [required] [ref=e57]: What is the card controls roadmap status?
            - paragraph [ref=e58]: Answers cite only documents you can access.
          - generic [ref=e59]:
            - text: Library
            - combobox "Library" [ref=e60]:
              - option "All accessible libraries" [selected]
              - option "product"
              - option "design"
              - option "leadership"
              - option "engineering"
              - option "sales"
              - option "partnerships"
          - button "Ask" [disabled] [ref=e62]
  - alert [ref=e63]
```