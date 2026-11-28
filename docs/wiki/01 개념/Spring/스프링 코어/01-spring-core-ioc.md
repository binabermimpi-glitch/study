---
type: concept
knowledge_type: practical-core
classification_reason: "Spring 애플리케이션의 객체 관리와 의존성 주입을 이해하는 핵심 지식이다."
difficulty: 초급
status: growing
prerequisites: []
related: []
sources:
  - "[2026-11-28 1편 Spring Framework와 IoC 컨테이너](</wiki/03%20%EC%B6%9C%EC%B2%98%20%EB%85%B8%ED%8A%B8/2026-11-28%201%ED%8E%B8%20Spring%20Framework%EC%99%80%20IoC%20%EC%BB%A8%ED%85%8C%EC%9D%B4%EB%84%88>)"
created: 2026-11-28
updated: 2026-11-28
---

# 1편 Spring Framework와 IoC 컨테이너

## Spring Framework와 Spring Boot

Spring Framework는 자바 애플리케이션에 객체 관리, 웹 요청 처리, 데이터 접근, 트랜잭션 같은 기능을 제공한다. Spring Boot는 이 프레임워크 위에서 스타터, 의존성 버전 관리, 자동 설정을 제공해 프로젝트를 빠르게 시작하도록 돕는다. 웹 스타터를 사용하면 내장 서버를 포함한 실행 가능한 JAR로 배포할 수 있다. Boot 프로젝트에서도 직접 빈을 등록해 구성을 조정할 수 있다.

| 영역 | 맡는 일 |
|---|---|
| Spring Core Container | 빈 생성·연결·관리 |
| Spring AOP | 로깅 등 여러 기능에 공통으로 필요한 동작 적용 |
| Spring MVC | HTTP 요청을 컨트롤러에 연결하고 응답 처리 |
| Spring Data | Repository 추상화로 데이터 접근 지원 |
| Spring Security | 인증과 권한 검사 |

강의는 2002년 Rod Johnson의 저서에서 시작해 오픈소스 공개, Spring Boot 생태계로 확장된 흐름을 소개한다. 개발 도구로는 IntelliJ IDEA, Eclipse 기반 Spring Tools, VS Code를 사용할 수 있다. VS Code의 Java 확장 팩은 실행·디버깅·테스트를, Spring Boot 확장 팩은 Boot 개발과 설정 파일 편집을 지원한다. 프로젝트 생성은 [Spring Initializr](https://start.spring.io/), 기능별 실습은 [Spring Guides](https://spring.io/guides), API 동작은 [Spring Framework 레퍼런스](https://docs.spring.io/spring-framework/reference/)에서 확인한다.

## 강의에서 다룬 디자인 패턴

| 분류 | 패턴과 적용 예 |
|---|---|
| 생성 | Singleton은 인스턴스를 공유한다. Factory Method는 생성 결정을 하위 타입에 위임한다. Abstract Factory는 관련 객체 집합의 생성을 묶는다. Builder는 옵션을 단계별로 지정한다. Prototype은 기존 객체를 복제한다. |
| 구조 | Adapter는 인터페이스를 변환하고 Bridge는 추상화와 구현을 분리한다. Composite는 트리 구조, Decorator는 동작 추가, Facade는 단순한 진입점, Flyweight는 공유 가능한 상태 재사용, Proxy는 호출 중개에 초점을 둔다. |
| 행위 | Chain of Responsibility는 처리기 체인, Command는 요청의 객체화, Interpreter는 문법 해석, Iterator는 순차 탐색, Mediator는 상호작용 중재, Memento는 상태 저장과 복원에 쓰인다. Observer는 변화 통지, State는 상태별 동작, Strategy는 알고리즘 교체, Template Method는 공통 절차와 재정의 단계, Visitor는 객체 구조에 대한 연산 분리에 쓰인다. |

Spring의 이벤트 발행과 리스너는 Observer 관점에서 읽을 수 있다. JdbcTemplate은 SQL 실행과 자원 관리의 공통 절차를 맡기고 행 변환을 콜백으로 받는 **템플릿-콜백** 방식이다. Spring 싱글톤의 공유 범위는 컨테이너와 빈 정의 기준이고, Spring의 prototype 스코프는 새 인스턴스를 만든다. 같은 이름의 GoF 패턴과 각각 구현 방식이 다르다.

## IoC 적용 전후 코드 읽기

적용 전에는 서비스가 구체적인 카드 결제 구현체를 생성자에서 직접 만든다.

```java
public class OrderService {
    private final PaymentProcessor paymentProcessor;

    public OrderService() {
        this.paymentProcessor = new CardPaymentProcessor();
    }

    public void processOrder(Order order) {
        paymentProcessor.processPayment(order.getAmount());
    }
}
```

적용 후에는 필요한 결제 처리기의 참조를 생성자로 받는다. 스프링에서는 서비스와 결제 처리기가 빈으로 등록돼 있어야 한다.

```java
@Service
public class OrderService {
    private final PaymentProcessor paymentProcessor;

    public OrderService(PaymentProcessor paymentProcessor) {
        this.paymentProcessor = paymentProcessor;
    }

    public void processOrder(Order order) {
        paymentProcessor.processPayment(order.getAmount());
    }
}
```

> [!question] PaymentProcessor는 반환 타입인가요? 필드는 어느 쪽인가요?
> `PaymentProcessor`는 선언 타입이다. 클래스 본문에서 메서드나 생성자 밖에 선언한 `paymentProcessor`가 필드다. 생성자 괄호 안의 같은 이름은 매개변수이고, `main()` 안의 `processor`는 지역 변수다. `processOrder()` 선언의 `void`가 반환 타입 자리에 해당한다.

```java
PaymentProcessor processor = new CardPaymentProcessor();
OrderService orderService = new OrderService(processor);
```

> [!question] orderService와 paymentProcessor는 각각 무엇을 참조하나요?
> `orderService`는 서비스 객체를 가리킨다. 그 객체의 필드인 `this.paymentProcessor`와 바깥의 `processor`는 같은 카드 결제 객체를 가리킨다. 카드 결제 객체는 첫 줄에서 한 번만 생성된다.

> [!question] BeanFactory가 미리 객체를 만든다는 뜻인가요?
> 생성자를 부르는 순간에 넘겨줄 결제 빈이 준비돼 있다는 뜻이다. 기본 설정의 일반 싱글톤은 보통 시작 중 만들어지고 지연 로딩 빈이나 prototype 빈은 필요할 때 만든다.

> [!question] IoC 안에 DI가 있다는 말은 무슨 뜻인가요?
> IoC는 누가 객체 생성·연결이나 생명주기를 제어하는지에 관한 개념이다. DI는 필요한 객체를 외부에서 전달받는 방식이다. 위의 두 줄을 직접 써도 서비스 입장에서는 생성자 DI다. 스프링이 이 작업을 맡으면 컨테이너가 DI로 객체를 조립한다. 스프링이 의존성 없는 빈을 생성하고 관리하는 것도 IoC에 해당한다.

| 강의의 예시 | 연결 방식 |
|---|---|
| 인터페이스 기반 | `PaymentService` 타입을 선언하고 예제는 필드로 주입받는다. 인터페이스는 생성자 주입과도 함께 쓸 수 있다. |
| 생성자 기반 | `ProductService(ProductRepository repo)`로 필요한 객체를 전달받는다. |
| 서비스 로케이터·팩토리 | 로케이터는 호출하는 쪽이 `getService()`를 호출하면 등록된 객체를 찾아준다. 팩토리는 객체를 생성하거나 준비한다. |

## 빈과 컨테이너 관련 인터페이스

| 용어 | 역할 |
|---|---|
| Bean | 스프링 컨테이너가 관리하는 객체 |
| BeanDefinition | 구현 타입, 스코프, 의존성 등 빈을 구성하는 메타데이터 |
| BeanFactory | 빈 조회 등 컨테이너의 기본 기능 |
| ApplicationContext | 빈 관리에 리소스 로딩, 국제화, 이벤트 발행 등을 더한 컨테이너 |
| BeanWrapper | 자바빈의 프로퍼티 값을 읽고 쓰는 추상화 |
| BeanPostProcessor | 빈 초기화 전후의 처리 지점을 제공하는 인터페이스 |
| FactoryBean | 특정 빈으로 제공할 객체를 만드는 스프링 인터페이스 |

`ApplicationContext`는 일반적으로 시작 시 비지연 싱글톤을 초기화한다. `ClassPathXmlApplicationContext`는 클래스패스의 XML 설정을, `AnnotationConfigApplicationContext`는 Java 설정 클래스를 읽을 수 있다. 스코프의 기본값은 singleton이며 prototype과 웹 스코프는 3편에서 예제로 확인한다.

## DAO·DTO와 JDBC 코드 읽기

> [!question] DAO와 DTO가 각각 뭐였죠?
> DAO(Data Access Object)는 데이터 접근 코드다. PIECE 질문 게시판에서 `QuestionDao.findById(10)`은 DB에서 질문을 읽는다. DAO는 `@Repository`로 등록해 주입할 수 있다. DTO(Data Transfer Object)는 요청이나 응답 데이터를 담는다. 조회한 뒤 생성하는 `QuestionResponse` 같은 DTO 인스턴스는 일반적으로 빈으로 등록할 필요가 없다.

```java
public record QuestionResponse(long id, String title, String content) {}
```

```java
public Question findById(long id) {
    return jdbcTemplate.queryForObject(
        "SELECT id, title, content FROM questions WHERE id = ?",
        (row, rowNum) -> new Question(
            row.getLong("id"),
            row.getString("title"),
            row.getString("content")
        ),
        id
    );
}
```

> [!question] 람다는 어디에 있고 RowMapper와 ResultSet은 어디에서 제공하나요?
> 두 번째 인자 전체가 람다다. Spring JDBC의 `RowMapper<Question>`에 해당하고, 현재 행을 읽어 `Question`을 반환한다. `row`는 표준 JDBC의 `ResultSet`, `rowNum`은 행의 순번이다. 마지막 인자 `id`는 SQL의 `?`에 바인딩된다.

`ResultSet`의 커서는 처음에 첫 행 앞에 있다. JDBC를 직접 쓰면 `while (rs.next())`로 다음 행에 이동하고 `rs.getLong("id")`처럼 현재 행을 읽는다. 컬럼 번호로 읽을 때는 `1`부터 센다. `RowMapper`에서는 JdbcTemplate이 커서를 이동시키므로 람다에서 `next()`를 호출하면 현재 읽어야 할 행을 건너뛸 수 있다.

- [Spring API RowMapper](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/jdbc/core/RowMapper.html)
- [Java 17 API ResultSet](https://docs.oracle.com/en/java/javase/17/docs/api/java.sql/java/sql/ResultSet.html)

다음 편 · [DI와 빈 설정](</wiki/01%20%EA%B0%9C%EB%85%90/Spring/%EC%8A%A4%ED%94%84%EB%A7%81%20%EC%BD%94%EC%96%B4/02-spring-core-di-and-configuration>)
