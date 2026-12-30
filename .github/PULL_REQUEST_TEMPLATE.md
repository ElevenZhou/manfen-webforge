## Summary / 变更摘要
Briefly describe what this PR changes and why.

## Related Issue / 关联 Issue
Closes #

## Type of Change / 变更类型
- [ ] Bug fix (`fix`)
- [ ] New feature or pack (`feat`)
- [ ] Documentation (`docs`)
- [ ] Chore / CI / Refactor (`chore`)

## Checklist / 提交前检查
- [ ] `src/kernel/` remains minimal (≤ 30 core exports, zero heavy external dependencies)
- [ ] Game parameters are data-driven (no scattered magic numbers)
- [ ] `npx tsc --noEmit` passes with 0 errors
- [ ] `npm run build` passes with 0 errors
- [ ] `npm run verify` passes with 0 `console.error` and 0 `pageerror` (attach screenshots if visuals changed)
