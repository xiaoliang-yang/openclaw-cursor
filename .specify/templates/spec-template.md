# 功能规格说明书：[FEATURE NAME]

<!-- 注意：本文档使用中文编写 -->

**功能分支**：`[###-feature-name]`  
**创建日期**：[DATE]  
**状态**：草稿  
**用户描述**："$ARGUMENTS"

## 用户场景与测试 *(必填)*

<!--
  IMPORTANT: User stories should be PRIORITIZED as user journeys ordered by importance.
  Each user story/journey must be INDEPENDENTLY TESTABLE - meaning if you implement just ONE of them,
  you should still have a viable MVP (Minimum Viable Product) that delivers value.
  
  Assign priorities (P1, P2, P3, etc.) to each story, where P1 is the most critical.
  Think of each story as a standalone slice of functionality that can be:
  - Developed independently
  - Tested independently
  - Deployed independently
  - Demonstrated to users independently
-->

### 用户故事 1 - [Brief Title] (优先级: P1)

[Describe this user journey in plain language]

**为何此优先级**：[Explain the value and why it has this priority level]

**独立测试**：[Describe how this can be tested independently - e.g., "Can be fully tested by [specific action] and delivers [specific value]"]

**验收场景**：

1. **前提** [initial state]，**当** [action]，**则** [expected outcome]
2. **前提** [initial state]，**当** [action]，**则** [expected outcome]

---

### 用户故事 2 - [Brief Title] (优先级: P2)

[Describe this user journey in plain language]

**为何此优先级**：[Explain the value and why it has this priority level]

**独立测试**：[Describe how this can be tested independently]

**验收场景**：

1. **前提** [initial state]，**当** [action]，**则** [expected outcome]

---

### 用户故事 3 - [Brief Title] (优先级: P3)

[Describe this user journey in plain language]

**为何此优先级**：[Explain the value and why it has this priority level]

**独立测试**：[Describe how this can be tested independently]

**验收场景**：

1. **前提** [initial state]，**当** [action]，**则** [expected outcome]

---

[根据需要添加更多用户故事，每个故事都需要分配优先级]

### 边界情况

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right edge cases.
-->

- 当 [boundary condition] 时会发生什么？
- 系统如何处理 [error scenario]？

## 需求 *(必填)*

<!--
  ACTION REQUIRED: The content in this section represents placeholders.
  Fill them out with the right functional requirements.
-->

### 功能需求

- **FR-001**: 系统必须 [具体能力，如 "允许用户创建账户"]
- **FR-002**: 系统必须 [具体能力，如 "验证电子邮件地址"]
- **FR-003**: 用户必须能够 [关键交互，如 "重置密码"]
- **FR-004**: 系统必须 [数据需求，如 "持久化用户偏好"]
- **FR-005**: 系统必须 [行为，如 "记录所有安全事件"]

*标记不明确需求的示例：*

- **FR-006**: 系统必须通过 [NEEDS CLARIFICATION: 未指定认证方式 - 邮箱/密码、SSO、OAuth？] 认证用户
- **FR-007**: 系统必须保留用户数据 [NEEDS CLARIFICATION: 未指定保留期限]

### 关键实体 *(若功能涉及数据则必填)*

- **[Entity 1]**：[它代表什么，关键属性（不含实现细节）]
- **[Entity 2]**：[它代表什么，与其他实体的关系]

## 成功标准 *(必填)*

<!--
  ACTION REQUIRED: Define measurable success criteria.
  These must be technology-agnostic and measurable.
-->

### 可衡量成果

- **SC-001**: [可衡量的指标，如 "用户可在2分钟内完成账户创建"]
- **SC-002**: [可衡量的指标，如 "系统可处理1000并发用户而不会降级"]
- **SC-003**: [用户满意度指标，如 "90%的用户在首次尝试时成功完成主要任务"]
- **SC-004**: [业务指标，如 "将关于[X]的支持工单减少50%"]
