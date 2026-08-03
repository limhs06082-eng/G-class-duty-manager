# 🏫 G-역할 당번 관리 앱 (G-Role Duty Manager)

> **초등학교 및 중·고등학교 담임교사를 위한 학급 역할·1인 1역·당번·청소구역 자동 순환 배정 및 스마트 전자칠판 대시보드**

![React](https://img.shields.io/badge/React-18.3-blue?logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue?logo=typescript)
![Vite](https://img.shields.io/badge/Vite-5.4-purple?logo=vite)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-38B2AC?logo=tailwind-css)
![License](https://img.shields.io/badge/License-MIT-green)

---

## 📌 주요 특징 및 핵심 기능

### 1. 👥 학생 & 역할(1인 1역) 스마트 관리
- **학생 관리**: 번호·이름 일괄 등록, 전학 및 보관 처리, 장기 결석, 특정 날짜/요일/역할 제외 조건 맞춤 설정.
- **역할 관리**: 1인 1역, 청소 당번, 우유 당번 등 세부 역할 등록, 필요 인원 및 교체 주기(매일/매주/격주/매월) 설정.
- **고정 & 제외 세부 지정**: 특정 역할을 전담해야 하거나 특정 역할을 피해야 하는 학생의 조건부 설정 지원.

### 2. 🎲 공정성 기반 자동 배정 엔진
- **알고리즘 기반 균형 배정**: 과거 수행 이력을 분석하여 학생별 역할 수행 횟수를 균등하게 맞춰주는 공정성 배정.
- **부분 재배정 & 잠금 기능**: 확정된 담당자를 '잠금'으로 고정하고, 나머지 역할만 선택적으로 재배정 가능.
- **다음 배정 미리보기**: 다음 주/다음 달 배정을 미리 생성해 점검하고, 원하는 시점에 확정 적용.

### 3. 🖥️ 스마트 전자칠판 집중 모드
- **교실 전자칠판 전용 대화면**: 멀리서도 한눈에 보이는 가독성 높은 역할 카드 레이아웃.
- **터치 체크리스트**: 당번 학생의 역할 수행 완료 여부를 간편하게 터치하여 체크.
- **오클릭 방지 잠금 모드**: 학생들이 칠판을 건드려도 설정이 변경되지 않도록 화면 잠금 지원.

### 4. 🔄 오늘만 교체 & 일시 당번 변경
- **갑작스러운 결석 대비**: 당일 결석 또는 장기 부재 발생 시 '오늘만 당번 교체' 모달로 대체 학생 지정.
- **실제 수행자 기록**: 대체 수행 기록을 별도로 누적하여 통계 및 이력의 정확성 유지.

### 5. 🖨️ A4 최적화 당번표 인쇄 & 출력을 위한 지원
- **다양한 인쇄 양식**: 주간 당번표, 월간 당번표, 청소구역 표, 학생별 역할표 등 A4 사이즈 자동 맞춤 지원.
- **깔끔한 출력 디자인**: UI 버튼, 메뉴, 배경 요소를 자동으로 숨기고 인쇄에 최적화된 서식 제공.

### 6. 💾 데이터 안정성 & 백업/복원
- **100% 로컬 저장 방식**: 모든 데이터는 교사의 브라우저(LocalStorage)에만 저장되어 외부 서버로 학생 개인정보가 유출되지 않음.
- **자동 검증 & 데이터 복구**: 앱 실행 시 데이터 무결성을 검사하고 손상 시 자동 백업 데이터로 복원.
- **JSON 내보내기/가져오기**: 백업 파일 검사 모달을 통해 데이터 이상 유무를 사전 확인 후 안전하게 복원.

---

## 🛠️ 기술 스택 (Tech Stack)

| 구분 | 기술 |
| :--- | :--- |
| **Frontend Framework** | React 18, TypeScript |
| **Build Tool** | Vite |
| **Styling** | Tailwind CSS, Lucide React Icons |
| **Animation** | Motion (`motion/react`) |
| **Persistence** | LocalStorage with Auto-Validation & Recovery Engine |

---

## 🚀 프로젝트 시작하기 (Getting Started)

### 1. Repository 클론
```bash
git clone https://github.com/your-username/g-role-duty-manager.git
cd g-role-duty-manager
```

### 2. 의존성 패키지 설치
```bash
npm install
```

### 3. 개발 서버 실행
```bash
npm run dev
```
브라우저에서 `http://localhost:3000`으로 접속하여 애플리케이션을 확인합니다.

### 4. 프로덕션 빌드 & 검증
```bash
# 타입 체크 및 린트 검사
npm run lint

# 앱 빌드
npm run build
```

---

## 🔒 개인정보 보호 및 보안 안내

- **G-역할 당번 관리 앱**은 별도의 외부 백엔드 서버나 클라우드 DB를 사용하지 않는 **Pure Client-side Web App**입니다.
- 학생 이름, 번호, 학급 정보 등 모든 데이터는 **사용자의 브라우저 내 로컬 저장소(LocalStorage)**에만 암호화/격리되어 저장됩니다.
- 브라우저 쿠키/캐시 삭제 시 데이터가 상실될 수 있으므로, [설정] 메뉴에서 주기적으로 **JSON 백업 파일 내보내기**를 권장합니다.

---

## 📄 라이선스 (License)

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.
