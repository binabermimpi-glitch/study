---
type: concept
knowledge_type: practical-core
classification_reason: "Spring 빈 등록과 의존성 주입 및 검증 설정에 사용하는 핵심 지식이다."
difficulty: 초급
status: growing
prerequisites:
  - "[01-spring-core-ioc](</wiki/01%20%EA%B0%9C%EB%85%90/Spring/%EC%8A%A4%ED%94%84%EB%A7%81%20%EC%BD%94%EC%96%B4/01-spring-core-ioc>)"
related: []
sources:
  - "[2026-11-29 2편 의존성 주입과 빈 설정](</wiki/03%20%EC%B6%9C%EC%B2%98%20%EB%85%B8%ED%8A%B8/2026-11-29%202%ED%8E%B8%20%EC%9D%98%EC%A1%B4%EC%84%B1%20%EC%A3%BC%EC%9E%85%EA%B3%BC%20%EB%B9%88%20%EC%84%A4%EC%A0%95>)"
created: 2026-11-29
updated: 2026-11-29
---

# 2편 의존성 주입과 빈 설정


## 생성자·세터·필드 주입

DI는 서비스가 직접 의존 객체를 만들던 일을 바깥으로 옮긴다. 동일한 서비스에 실제 저장소나 테스트용 저장소를 넘길 수 있어 결합도를 낮추고 테스트를 쉽게 한다.

| 방식 | 스프링이 참조를 넘기는 곳 | 특징 |
|---|---|---|
| 생성자 주입 | 객체를 만들 때 생성자 인자로 전달 | 필수 의존성이 드러나고 필드를 `final`로 선언할 수 있다. |
| 세터 주입 | 객체를 만든 다음 세터를 호출 | 초기값이 없어도 생성은 가능하다. 공개 세터를 다시 호출하면 참조를 교체할 수 있다. |
| 필드 주입 | 객체를 만든 다음 필드에 직접 대입 | 코드가 짧다. 직접 `new`를 호출하는 단위 테스트에서 의존성을 전달하기 어렵다. |

```java
@Service
public class ProductService {
    private final ProductRepository repository;

    public ProductService(ProductRepository repository) {
        this.repository = repository;
    }

    public List<Product> findAll() {
        return repository.findAll();
    }
}
```

> [!question] ProductService에서 생성자는 몇 개인가요? 왜 @Autowired를 붙였나요?
> 생성자는 클래스와 이름이 같은 `ProductService(...)` 하나다. `findAll()`은 반환 타입이 있는 메서드다. 생성자가 하나일 때 `@Autowired`는 생략할 수 있다. 슬라이드는 주입 지점을 표시하려고 붙인 것으로 읽을 수 있다. 인자 없는 생성자도 함께 정의했다면 의존성을 받는 생성자에 `@Autowired`를 붙여 선택을 명시할 수 있다. 여러 생성자가 있다고 항상 붙여야 하는 것은 아니다.

> [!question] final은 한 번 저장한 객체를 못 바꾸게 하나요?
> 생성자에서 저장한 **참조**를 다른 참조로 교체할 수 없게 한다. 그 참조로 저장소의 메서드를 호출할 수 있다. 생성자 주입에서 순환 의존성이 해결되지 않으면 보통 컨테이너 시작 중에 발견된다.

```java
@Service
public class UserService {
    private UserDao userDao;

    @Autowired
    public void setUserDao(UserDao dao) {
        this.userDao = dao;
    }
}
```

> [!question] 필드에 값을 저장하는데 왜 세터 주입인가요? 다른 참조도 넣을 수 있나요?
> 스프링이 값을 전달하는 곳이 `setUserDao(...)`이므로 세터 주입이다. `new UserService()` 직후의 필드는 이 예에서 `null`이다. 스프링이 세터를 호출하면 참조가 들어가고, 이후 사용자가 공개 세터를 다시 호출하면 참조를 바꿀 수 있다. 재대입이 가능한 이유는 필드가 `final`이 아니고 세터가 대입하기 때문이다.

```java
@Autowired
private UserDao userDao;
```

> [!question] 필드 주입은 왜 가능하면 피하나요?
> 스프링이 관리하는 객체라면 리플렉션 등을 이용해 접근 제한된 필드에도 주입한다. 테스트에서 직접 `new UserService()`를 하면 스프링의 주입 단계가 없어서 필드가 비어 있다. 생성자 주입은 `new UserService(testDao)`로 의존성을 눈에 보이게 전달할 수 있다.

## XML로 빈 등록하기

XML을 클래스패스에 두고 `ClassPathXmlApplicationContext("applicationContext.xml")`로 읽을 수 있다. 아래는 `<beans>` 안에 들어갈 부분이다.

```xml
<bean id="userDao" class="com.example.UserDaoImpl" />
<bean id="userService" class="com.example.UserService">
    <property name="userDao" ref="userDao" />
</bean>
```

> [!question] property의 name은 매개변수 이름인가요?
> `name="userDao"`는 빈의 속성 이름이라 `setUserDao(...)`로 이어진다. `ref="userDao"`는 **찾을 빈의 ID**다. `setUserDao(UserDao dao)`처럼 매개변수 이름을 바꿔도 속성 이름은 같다. 생성자 주입을 XML로 표현할 경우 `<constructor-arg ref="userDao" />`를 사용한다.

## 어노테이션과 Java 설정

| 선언 | 역할 |
|---|---|
| `@Component` | 범용 컴포넌트 |
| `@Service` | 서비스 계층 |
| `@Repository` | 데이터 접근 계층. 관련 인프라와 함께 데이터 접근 예외 변환에도 쓰인다. |
| `@Controller` | 웹 요청 처리 계층 |
| `@Configuration` | 빈 설정을 포함하는 Java 클래스 |
| `@Bean` | 메서드 반환 객체를 빈으로 제공 |
| `@ComponentScan` | 시작 패키지에서 컴포넌트를 찾아 빈 등록 |

```java
@Configuration
@ComponentScan(basePackages = "com.example")
public class AppConfig {

    @Bean
    public UserDao userDao() {
        return new UserDaoImpl();
    }

    @Bean
    public UserService userService(UserDao userDao) {
        return new UserService(userDao);
    }
}
```

이 예제의 `UserService`와 DAO 구현체는 위 `@Bean` 메서드로 등록한다고 가정한다. 동일한 구현체를 스캔으로도 등록하면 후보가 중복될 수 있다. 강의의 `DataSource dataSource() { return new BasicDataSource(); }`도 같은 방식으로 외부 라이브러리 객체를 등록하는 예다. 실제 DB 연결에는 접속 설정이 필요하다.

> [!question] @Configuration은 XML을 대신하나요? 어떤 확장자로 만들죠?
> `AppConfig.java`라는 일반 Java 파일에 작성한다. `@Configuration` 클래스 전체가 XML의 `<beans>` 구성에, 각 `@Bean` 메서드가 `<bean>` 정의에 대응한다. 기본적으로 메서드 이름이 빈 이름이다. Boot 메인 클래스가 `com.example`에 있다면 `com.example.config`에 둔 설정 클래스는 기본 스캔 범위에 포함된다.

> [!question] paymentProcessor() 같은 @Bean 메서드는 스프링이 호출하나요?
> 맞다. 스프링이 빈을 만들 때 메서드를 호출한다. 위 코드의 `userService(UserDao userDao)`에는 스프링이 타입에 맞는 DAO를 전달하고, 메서드는 그 DAO를 서비스 생성자에 넘긴다. 결제 예제에서 결제 메서드를 호출할 때는 서비스가 이미 저장한 참조를 사용한다. 기본 싱글톤이면 요청마다 `@Bean` 메서드를 다시 호출하지 않는다.

> [!question] basePackages가 com.example이면 어디까지 보나요?
> `com.example`과 `com.example.service`, `com.example.repository.user` 같은 하위 패키지까지 스캔한다. `com.other`와 `com.examples`는 범위 밖이다. 스캔 범위 안에서도 기본 필터에 맞는 컴포넌트만 등록한다. 범위 밖 클래스의 객체도 `@Bean`으로 등록할 수 있다. 옵션 이름은 `basePackages`다.

> [!question] XML과 어노테이션 중 실무에서는 무엇을 많이 쓰나요?
> 새 Spring Boot 프로젝트에서는 Java 기반 설정과 컴포넌트 스캔을 우선 익히면 된다. 기존 프로젝트에서는 XML 설정을 만날 수 있다. XML은 `ref`에서 빈의 `id`를 따라가고, 어노테이션 주입은 생성자 매개변수 타입에서 등록된 구현체를 따라간다. [Spring Boot 설정 클래스](https://docs.spring.io/spring-boot/reference/using/configuration-classes.html)

## 타입 검색, 후보 선택, 선택적 주입

```java
@Service
public class OrderService {
    private final PaymentService paymentService;

    public OrderService(
        @Qualifier("creditCardPayment") PaymentService paymentService
    ) {
        this.paymentService = paymentService;
    }
}
```

`CreditCardPaymentService`를 `@Service("creditCardPayment")`로 등록했다고 가정한다. 스프링은 `PaymentService` 타입의 후보를 찾고 `@Qualifier`의 조건으로 좁힌다. XML의 `ref`는 ID를 직접 가리킨다. 슬라이드의 필드 주입 예에서 `@Qualifier`는 `@Autowired`와 함께 작성한다.

`@Autowired(required = false)`를 붙인 필드는 맞는 빈이 없으면 주입을 건너뛴다. 초기값이 없는 필드라면 `null`이므로 사용 전에 확인한다. `@PostConstruct`는 주입이 끝난 뒤의 준비 작업에 쓰며 3편에서 다룬다.

## Bean Validation 어노테이션 20개

| # | 어노테이션 | 규칙 |
|---:|---|---|
| 1 | `@Valid` | Spring MVC에서 요청 DTO 검증을 적용한다. 중첩된 객체에도 검증을 전파할 수 있다. |
| 2 | `@NotNull` | null 금지 |
| 3 | `@NotEmpty` | null과 빈 문자열·컬렉션 등 금지 |
| 4 | `@NotBlank` | null, 빈 문자열, 공백만 있는 문자열 금지 |
| 5 | `@Size` | 문자열 길이나 컬렉션 원소 수 제한 |
| 6 | `@Email` | 이메일 형식 검사 |
| 7 | `@Pattern` | 정규식 검사 |
| 8 | `@Min` | 지정 수 이상 |
| 9 | `@Max` | 지정 수 이하 |
| 10 | `@Positive` | 0 초과 |
| 11 | `@PositiveOrZero` | 0 이상 |
| 12 | `@Negative` | 0 미만 |
| 13 | `@NegativeOrZero` | 0 이하 |
| 14 | `@DecimalMin` | 소수를 포함한 하한 지정 |
| 15 | `@DecimalMax` | 소수를 포함한 상한 지정 |
| 16 | `@Digits` | 정수부와 소수부의 최대 자릿수 지정 |
| 17 | `@Past` | 과거만 허용 |
| 18 | `@PastOrPresent` | 과거 또는 현재 허용 |
| 19 | `@Future` | 미래만 허용 |
| 20 | `@AssertTrue` | true 요구. `Boolean`의 누락도 막으려면 `@NotNull` 병용. |

```java
public record CreateQuestionRequest(
    @NotBlank @Size(max = 100) String title,
    @NotBlank String content
) {}
```

```java
@PostMapping("/questions")
public void createQuestion(@Valid @RequestBody CreateQuestionRequest request) {
    questionService.create(request);
}
```

Spring MVC는 요청 본문을 DTO로 변환하고 검증 설정에 따라 규칙을 검사한다. 기본적인 본문 검증 실패는 HTTP 400으로 처리된다. `@Size(min = 2)`는 공백 두 칸도 길이로 세므로 제목처럼 실제 내용이 필수라면 `@NotBlank`를 같이 쓴다.

> [!question] @Email은 @만 검사하나요? 이메일 인증은 왜 필요하죠?
> `@Email`은 이메일 형태를 검사하며 정확히 어느 형태를 허용하는지는 구현체에 따라 다를 수 있다. `null`을 허용하므로 필수라면 `@NotBlank`를 함께 쓴다. 특정 도메인만 받으려면 `@Email(regexp = "...")`나 `@Pattern`으로 조건을 더한다. 도메인 철자가 틀려도 형식 검사는 통과할 수 있고, 인증 코드는 사용자가 그 주소의 메일을 받을 수 있는지 확인한다.

이전 편 · [Spring Framework와 IoC 컨테이너](</wiki/01%20%EA%B0%9C%EB%85%90/Spring/%EC%8A%A4%ED%94%84%EB%A7%81%20%EC%BD%94%EC%96%B4/01-spring-core-ioc>)  
다음 편 · [빈 스코프와 생명주기](</wiki/01%20%EA%B0%9C%EB%85%90/Spring/%EC%8A%A4%ED%94%84%EB%A7%81%20%EC%BD%94%EC%96%B4/03-spring-core-bean-lifecycle>)
