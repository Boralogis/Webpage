# Git 원격 저장소(Remote) 및 배포 가이드

이 프로젝트는 **테스트용 저장소**와 **실제 도메인 배포용 저장소** 두 개의 GitHub 원격 저장소를 사용합니다.

## 원격 저장소 목록

| 별칭 (Remote) | 용도 | 저장소 URL |
| :--- | :--- | :--- |
| `origin` | 개발 및 테스트용 | `https://github.com/coducation12/WebDev.git` |
| `bora` | **실제 도메인 배포용 (Production)** | `https://github.com/boralogis2013/Webpage.git` |

## Push 규칙 (항상 확인 후 실행)

- **테스트 반영 시**:
  ```bash
  git push origin main
  ```
- **실제 도메인 배포 시** (Vercel 무료 플랜 자동 배포를 위해 `Boralogis` 작성자 사용):
  ```bash
  git -c user.name="Boralogis" -c user.email="bora9954@boralogis.com" commit --allow-empty -m "Deploy to bora"
  git push bora main
  ```

> [!IMPORTANT]
> `commit` 및 `push` 요청 시 **어느 원격 저장소(`origin` 또는 `bora`)로 푸시할지** 반드시 확인하고 진행합니다.
