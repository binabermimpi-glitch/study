---
type: concept
knowledge_type: practical-core
classification_reason: "Spring 빈의 범위·생명주기와 환경 설정 및 컨테이너 활용에 필요한 핵심 지식이다."
difficulty: 초급
status: growing
prerequisites:
  - "[02-spring-core-di-and-configuration](</wiki/01%20%EA%B0%9C%EB%85%90/Spring/%EC%8A%A4%ED%94%84%EB%A7%81%20%EC%BD%94%EC%96%B4/02-spring-core-di-and-configuration>)"
related: []
sources:
  - "[2026-11-29 3편 빈 스코프, 생명주기와 스프링 활용](</wiki/03%20%EC%B6%9C%EC%B2%98%20%EB%85%B8%ED%8A%B8/2026-11-29%203%ED%8E%B8%20%EB%B9%88%20%EC%8A%A4%EC%BD%94%ED%94%84,%20%EC%83%9D%EB%AA%85%EC%A3%BC%EA%B8%B0%EC%99%80%20%EC%8A%A4%ED%94%84%EB%A7%81%20%ED%99%9C%EC%9A%A9>)"
created: 2026-11-29
updated: 2026-11-29
---

# 3편 빈 스코프, 생명주기와 스프링 활용


## 빈 스코프

| 스코프 | 인스턴스 범위 |
|---|---|
| singleton | 기본값. 같은 컨테이너의 같은 빈 정의에서 한 인스턴스를 공유한다. |
| prototype | 컨테이너가 해당 의존성을 새로 해결하거나 직접 조회할 때마다 새 인스턴스를 제공한다. |
| request | HTTP 요청마다 하나 |
| session | HTTP 세션마다 하나 |
| application | 웹 애플리케이션의 ServletContext마다 하나 |

웹 스코프는 웹 환경을 지원하는 컨텍스트가 필요하다. 싱글톤 빈을 등록했다고 해서 그 빈의 가변 필드까지 동시 접근에 안전해지지는 않는다. 다음의 카운터는 참조 공유를 확인하는 실습용이다.

```java
@Configuration
class CounterConfig {
    @Bean
    @Scope("prototype")
    QuestionCounter questionCounter() {
        return new QuestionCounter();
    }
}

class QuestionCounter {
    private int count;

    int increment() {
        return ++count;
    }

    int getCount() {
        return count;
    }
}
```

```java
try (var context = new AnnotationConfigApplicationContext(CounterConfig.class)) {
    var first = context.getBean(QuestionCounter.class);
    var second = context.getBean(QuestionCounter.class);

    first.increment();

    System.out.println(first == second);    // false
    System.out.println(first.getCount());   // 1
    System.out.println(second.getCount());  // 0
}
```

> [!question] prototype이면 메서드를 호출할 때마다 바뀌나요?
> 위 예에서는 컨테이너에 두 번 조회했으므로 객체가 둘이다. `@Scope("prototype")`를 빼면 같은 객체를 받아 출력은 `true`, `1`, `1`이 된다. 싱글톤 서비스의 생성자에서 prototype 객체를 한 번 받으면 그 참조를 계속 쓴다. 호출마다 새 객체가 필요하다면 `ObjectProvider<QuestionCounter>`를 주입받고 필요한 시점에 `getObject()`를 호출할 수 있다.

## 생성, 주입, 초기화, 종료

컨테이너는 XML·컴포넌트 스캔·Java 설정에서 빈 정의를 읽는다. 생성자 주입은 객체 생성 중에, 세터·필드 주입은 생성 뒤에 일어난다. 주입이 끝나면 설정된 초기화 콜백이 실행된다. 비지연 싱글톤은 일반적으로 컨텍스트 시작 중 초기화된다. 컨텍스트를 정상적으로 닫을 때 관리되는 싱글톤 빈의 종료 콜백이 실행된다.

> [!question] 필드 주입을 했으면 이미 초기화된 것 아닌가요?
> `userRepository` 필드는 이미 채워졌다. `@PostConstruct`는 받은 저장소를 써서 캐시를 채우거나 준비 작업을 수행하는 데 쓴다. 추가 준비 작업이 없다면 콜백을 둘 필요가 없다.

| 초기화 메서드 주의사항 | 의미 |
|---|---|
| 인스턴스 메서드 | 일반적인 빈의 콜백에는 `static`을 붙이지 않는다. |
| `final` | Jakarta의 일반 규칙에 맞춰 콜백 메서드에는 붙이지 않는다. 주입받는 필드의 `final`은 별개다. |
| 반환 타입과 파라미터 | 일반 빈에서는 `void init()`처럼 선언한다. DAO는 이미 주입된 필드에서 꺼내 쓴다. |
| 예외 처리 | 일반 콜백은 체크 예외를 밖으로 던지지 않는다. 필수 준비 작업의 실패를 전파하면 해당 빈 초기화가 실패한다. 선택적 준비 작업이라면 실패를 기록하고 대체 경로를 사용할 수 있다. |

`@PreDestroy`는 정상 종료 시 직접 관리하는 연결, 소켓, 스레드 풀 등 자원을 정리하는 데 쓰인다. 일반 prototype 빈은 컨테이너가 초기화해 반환한 뒤 소멸까지 관리하지 않으므로 자원 해제 책임을 따로 정해야 한다.

### BookService 캐시 예제

```java
@Service
public class BookService {
    private final BookRepository bookRepository;
    private Map<Long, Book> bookCache;

    public BookService(BookRepository bookRepository) {
        this.bookRepository = bookRepository;
    }

    @PostConstruct
    public void initialize() {
        bookCache = new HashMap<>();
        bookRepository.findAll().forEach(book ->
            bookCache.put(book.getId(), book)
        );
    }

    @PreDestroy
    public void shutdown() {
        bookCache.clear();
    }
}
```

`Map`, `HashMap`은 `java.util`에 있고, 최신 Jakarta 기반 프로젝트에서는 생명주기 어노테이션을 `jakarta.annotation`에서 가져온다.

> [!question] Map과 HashMap은 뭐가 다르고 람다는 어떻게 읽나요?
> `Map<Long, Book>`은 키로 `Long`, 값으로 `Book`을 사용하는 인터페이스 타입이다. `HashMap`은 실제 객체의 구현 클래스다. `forEach`는 조회한 책을 하나씩 람다에 넘겨 ID를 키로 저장한다.

```java
for (Book book : bookRepository.findAll()) {
    bookCache.put(book.getId(), book);
}
```

| 호출 | 결과 |
|---|---|
| `put(10L, book)` | ID 10을 키로 값을 저장한다. 같은 키에 다시 넣으면 새 값으로 교체한다. |
| `get(10L)` | ID 10에 해당하는 책을 조회한다. 이 캐시에 없으면 `null`이다. |
| `containsKey(10L)` | 해당 키가 있는지 확인한다. |
| `remove(10L)` | 해당 키의 항목을 지운다. |
| `clear()` | 캐시 전체를 비운다. DB에는 영향을 주지 않는다. |

## 프로퍼티와 환경별 빈

Spring Boot에서는 `application.properties` 또는 `application.yml`을 사용한다. 일반 Java 설정에서 별도 프로퍼티 파일을 로드할 때는 `@PropertySource`를 사용할 수 있다. `@Value`는 빈 참조 대신 설정 값을 넣을 때 쓰인다.

```properties
app.name=PIECE
app.version=1.0.0
```

```java
@Service
class ConfigurableService {
    private final String appName;

    ConfigurableService(@Value("${app.name}") String appName) {
        this.appName = appName;
    }
}
```

`@Profile("dev")`와 `@Profile("prod")`는 활성 프로필에 따라 구성이나 컴포넌트를 등록할지 결정한다. 예를 들어 개발은 내장 H2를, 운영은 운영 환경의 데이터소스를 사용하도록 구성할 수 있다. Boot에서는 `spring.profiles.active=dev` 등으로 활성 프로필을 지정한다.

## BeanFactory와 FactoryBean

> [!question] FactoryBean은 GoF의 Factory Method 패턴인가요?
> `BeanFactory.getBean(...)`은 컨테이너에서 빈을 가져오는 API다. `FactoryBean<T>.getObject()`는 스프링에 제공할 객체를 얻는 메서드다. 생성 코드를 넣으면 넓은 의미의 팩토리 메서드라고 부를 수 있다. GoF Factory Method 패턴은 상위 타입이 생성 메서드를 사용하고 하위 타입이 재정의해 생성할 구체 타입을 고르는 구조를 가리킨다.

### ConnectionFactoryBean 코드 읽기

```java
public class ConnectionFactoryBean implements FactoryBean<Connection> {
    private final String url;
    private final String username;
    private final String password;

    public ConnectionFactoryBean(String url, String username, String password) {
        this.url = url;
        this.username = username;
        this.password = password;
    }

    @Override
    public Connection getObject() throws SQLException {
        return DriverManager.getConnection(url, username, password);
    }

    @Override
    public Class<?> getObjectType() {
        return Connection.class;
    }

    @Override
    public boolean isSingleton() {
        return false;
    }
}
```

| 메서드 | 역할 |
|---|---|
| `getObject()` | 팩토리가 제공할 객체를 반환한다. 예제는 호출할 때마다 JDBC 연결을 연다. |
| `getObjectType()` | 결과 타입을 스프링에 알려준다. 이 예에서는 DB 연결 없이 `Connection.class`를 반환한다. |
| `isSingleton()` | 결과 객체의 공유 여부를 알린다. 예제는 `false`이므로 연결을 싱글톤으로 캐시하지 않는다. 팩토리 자체의 스코프는 팩토리 빈 정의가 정한다. |

```java
// dbConnection이라는 이름으로 위 팩토리를 등록했다고 가정한다.
try (Connection connection = context.getBean("dbConnection", Connection.class)) {
    // connection을 사용한다.
}

ConnectionFactoryBean factory =
    context.getBean("&dbConnection", ConnectionFactoryBean.class);
```

일반 이름은 팩토리가 제공하는 결과이고 `&`가 붙은 이름은 팩토리 객체 자체다. 직접 연 연결은 사용 후 닫는다. JNDI 자원 조회, 프록시 구성, 환경·설정에 따른 결과 객체 구성처럼 객체를 얻는 절차가 있는 경우에도 활용할 수 있다. 빈 등록 자체를 환경별로 선택할 때는 앞에서 본 `@Profile` 같은 설정을 쓴다. [Spring API FactoryBean](https://docs.spring.io/spring-framework/docs/current/javadoc-api/org/springframework/beans/factory/FactoryBean.html)

## 국제화와 MessageSource

```java
@Bean
public MessageSource messageSource() {
    var source = new ResourceBundleMessageSource();
    source.setBasename("messages");
    source.setDefaultEncoding("UTF-8");
    return source;
}
```

번역 문구는 개발자가 준비한다. 예를 들어 `src/main/resources/messages_ko.properties`에는 `welcome.message={0}님, 환영합니다.`를, `messages_id.properties`에는 `welcome.message=Selamat datang, {0}!`를 넣는다.

```java
String welcome = messageSource.getMessage(
    "welcome.message",
    new Object[]{"Spring"},
    Locale.forLanguageTag("id-ID")
);
```

`MessageSource`가 로케일에 맞는 문구를 찾고 `{0}`에 인자를 넣는다. Hanguk Step처럼 여러 언어를 지원할 때 동일한 메시지 키를 공유할 수 있다.

## 테스트와 컨테이너 확장

| 주제 | 코드 읽는 기준 |
|---|---|
| 단위 테스트 | Mockito의 `@Mock`으로 저장소를 만들고 `@InjectMocks` 또는 생성자로 서비스에 전달한다. `when(...).thenReturn(...)`으로 응답을 정하고 서비스의 결과를 검사한다. |
| 통합 테스트 | `@SpringBootTest`로 컨텍스트를 시작해 서비스와 저장소를 함께 검증한다. 테스트 데이터는 운영 환경과 격리된 DB를 사용한다. |
| 싱글톤 레지스트리 | 컨테이너가 생성된 싱글톤을 이름에 연결해 보관하고 다음 조회에서 재사용한다. |
| BeanPostProcessor | 프로세서 자체를 빈으로 등록한다. `postProcessBeforeInitialization`과 `postProcessAfterInitialization`에서 빈에 전후 처리를 적용하며, 빈을 그대로 반환하거나 감싼 객체를 반환할 수 있다. 클래스에 붙은 `@Service`를 확인하려면 어노테이션 존재를 검사한다. |
| ObjectProvider | `getIfAvailable()`로 필요할 때 빈을 조회한다. 빈이 없을 수 있다면 반환값의 `null` 여부를 확인한다. |
| 순환 의존성 | 서비스 간 책임을 재검토한다. `@Lazy`로 일부 의존성의 확인을 지연할 수 있지만 순환 관계 자체는 설계상 남는다. |
| 커스텀 스코프 | `Scope` 구현을 컨테이너에 등록해 특별한 보관·조회 범위가 필요한 빈에 지정한다. |

대규모 프로젝트에서도 인터페이스에 의존하고 객체 연결을 설정에 두면 구현을 바꾸거나 테스트용 객체로 교체하기 쉬워진다. 실습에서는 같은 `UserService`를 XML의 `ref`로 연결해 보고, Java 설정에서는 `@Bean` 매개변수나 컴포넌트의 생성자에서 연결을 따라가면 된다.

이전 편 · [DI와 빈 설정](</wiki/01%20%EA%B0%9C%EB%85%90/Spring/%EC%8A%A4%ED%94%84%EB%A7%81%20%EC%BD%94%EC%96%B4/02-spring-core-di-and-configuration>)
