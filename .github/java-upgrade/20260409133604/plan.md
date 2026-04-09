# Upgrade Plan: Smart Evacuation Web (20260409133604)

- **Generated**: 2026-04-09 19:07:47 IST
- **HEAD Branch**: main
- **HEAD Commit ID**: 086afb68ecb06434a1515f623a16b438318c78b7

## Available Tools

**JDKs**
- JDK 17.0.16: /opt/homebrew/Cellar/openjdk@17/17.0.16/libexec/openjdk.jdk/Contents/Home/bin (baseline step)
- JDK 25.0.2: /Users/pruthvisamane/Library/Java/JavaVirtualMachines/openjdk-25.0.2/Contents/Home/bin (target validation step)

**Build Tools**
- Maven 3.9.11: /opt/homebrew/Cellar/maven/3.9.11/bin
- Maven 3.9.14: /Users/pruthvisamane/.maven/maven-3.9.14/bin (installed in step 1)

## Guidelines

- Upgrade Java runtime to the latest LTS version (Java 25).

## Options

- Working branch: appmod/java-upgrade-20260409133604
- Run tests before and after the upgrade: true

## Upgrade Goals

- Upgrade Java from 17 to 25.

### Technology Stack

| Technology/Dependency | Current | Min Compatible | Why Incompatible |
| --------------------- | ------- | -------------- | ---------------- |
| Java | 17 | 25 | User requested latest LTS runtime. |
| Spring Boot | 3.3.2 | 4.0.x | Spring Boot 4.x is the target line aligned for latest Java support. |
| Spring Framework | 6.1.x (managed by Boot 3.3.2) | 7.0.x | Spring Framework 7 is managed by Spring Boot 4.x. |
| Maven | 3.9.11 | 3.9.14 | Upgraded to latest available tool version and validated successfully with Java 25 in this project. |
| maven-compiler-plugin | inherited via Spring Boot parent | 3.14+ / 4.x | Java 25 compilation requires a recent compiler plugin. |
| maven-surefire-plugin | inherited via Spring Boot parent | 3.3+ | Modern JDK test execution requires recent Surefire provider support. |

### Derived Upgrades

- Upgrade Spring Boot from 3.3.2 to 4.0.x to align managed stack with Java 25.
- Upgrade Spring Framework managed version from 6.1.x to 7.0.x via Spring Boot 4.0.x.
- Upgrade Maven from 3.9.11 to the latest available installable release and validate Java 25 build compatibility.
- Ensure effective compiler/test plugins resolve to Java 25-compatible versions through updated parent/BOM.

## Upgrade Steps

- **Step 1: Setup Environment**
  - **Rationale**: Ensure required JDK/build tool versions are available before source changes.
  - **Changes to Make**:
    - [ ] Install or confirm Java 25 JDK availability.
    - [ ] Upgrade Maven from 3.9.11 to latest available installable version.
    - [ ] Confirm executable paths used in subsequent steps.
  - **Verification**:
    - Command: `appmod-list-jdks` and `appmod-list-mavens`
    - Expected: Java 25 and upgraded Maven available.

- **Step 2: Setup Baseline**
  - **Rationale**: Capture pre-upgrade compilation and test pass baseline.
  - **Changes to Make**:
    - [ ] Run baseline compile (including test sources) on Java 17.
    - [ ] Run baseline test suite on Java 17.
    - [ ] Record baseline pass/fail counts in progress tracking.
  - **Verification**:
    - Command: `mvn clean test-compile -q && mvn clean test -q`
    - JDK: /opt/homebrew/Cellar/openjdk@17/17.0.16/libexec/openjdk.jdk/Contents/Home
    - Expected: Establish compile result and baseline test pass rate.

- **Step 3: Upgrade Build Configuration to Java 25 Stack**
  - **Rationale**: Apply project file changes required to target latest LTS runtime with compatible framework/tool versions.
  - **Changes to Make**:
    - [ ] Update `java.version` to 25 in Maven properties.
    - [ ] Upgrade Spring Boot parent from 3.3.2 to 4.0.x.
    - [ ] Add or adjust Maven plugin versions only if required by compilation.
    - [ ] Resolve any compile-time API/configuration incompatibilities.
  - **Verification**:
    - Command: `mvn clean test-compile -q`
    - JDK: /Users/pruthvisamane/Library/Java/JavaVirtualMachines/openjdk-25.0.2/Contents/Home
    - Expected: Compilation succeeds for both main and test sources.

- **Step 4: Final Validation**
  - **Rationale**: Confirm all goals and success criteria are met on final target runtime.
  - **Changes to Make**:
    - [ ] Verify target versions in `pom.xml`.
    - [ ] Resolve any remaining temporary fixes/TODOs.
    - [ ] Run full clean build and full tests on Java 25.
    - [ ] Fix all failing tests until 100% pass rate.
  - **Verification**:
    - Command: `mvn clean test -q`
    - JDK: /Users/pruthvisamane/Library/Java/JavaVirtualMachines/openjdk-25.0.2/Contents/Home
    - Expected: Compile success and 100% passing tests.

## Key Challenges

- **Spring Boot 4 Migration Surface**
  - **Challenge**: Parent upgrade may update transitive and plugin versions with stricter defaults.
  - **Strategy**: Keep code changes minimal, validate compilation immediately, and patch only concrete breakages.

- **Java 25 Toolchain Compatibility**
  - **Challenge**: Build tools/plugins may fail if not upgraded to compatible versions.
  - **Strategy**: Upgrade Maven early and verify effective plugin behavior during setup and compile steps.
