---
type: concept
knowledge_type: practical-core
classification_reason: "백엔드 데이터 접근과 트랜잭션을 이해하는 실무 핵심 지식이다."
difficulty: 초급
status: growing
prerequisites: []
related: []
sources:
  - "[2026-12-06 Spring Data Web 학습 정리](</wiki/03%20%EC%B6%9C%EC%B2%98%20%EB%85%B8%ED%8A%B8/2026-12-06%20Spring%20Data%20Web%20%ED%95%99%EC%8A%B5%20%EC%A0%95%EB%A6%AC>)"
  - "[2026-12-07 Spring Data Web 학습 정리](</wiki/03%20%EC%B6%9C%EC%B2%98%20%EB%85%B8%ED%8A%B8/2026-12-07%20Spring%20Data%20Web%20%ED%95%99%EC%8A%B5%20%EC%A0%95%EB%A6%AC>)"
created: 2026-12-06
updated: 2026-12-07
---

# 1편 데이터 접근: JDBC와 MyBatis

> 코드 예제는 학습용 발췌이며, 필요한 빈과 테이블이 설정되어 있다고 가정한다.

## 빌드와 실행 환경

Maven은 `pom.xml`의 의존성을 준비하고 컴파일, 테스트, 패키징을 진행한다. 컴파일러는 JDK가 제공한다. 앱이 실행되면 MySQL Connector/J가 자바 프로그램과 MySQL 서버 사이의 JDBC 통신을 맡는다. 교재 실습은 성적 관리(JdbcTemplate), Person 관리(MVC와 XML), 상품 관리(MyBatis), JPA 실습으로 이어진다.

## 웹 요청에서 DB까지

View는 입력과 출력, Controller는 HTTP 요청과 입력 형식 검사, Service는 업무 흐름과 트랜잭션, Repository는 DB 접근을 맡는다. `Order`, `Person` 같은 모델 객체는 데이터를 담아 전달한다.

```java
@Service
public class OrderService {
    private final OrderRepository orderRepository;

    public OrderService(OrderRepository orderRepository) {
        this.orderRepository = orderRepository;
    }

    public void placeOrder(long productId, int quantity) {
        orderRepository.insertOrder(productId, quantity);
    }
}
```

> [!question] Controller에도 Service가 같은 방식으로 들어가나요?
> 그렇다. Controller는 Service를, Service는 Repository를, JDBC Repository는 JdbcTemplate을 생성자로 받을 수 있다. 왼쪽 `this.orderRepository`는 필드이고 오른쪽은 전달받은 생성자 인자다. `final`은 참조의 재대입을 막는다. 주문마다 바뀌는 값인 상품 ID와 수량은 메서드 인자로 받는다.

## 데이터 접근 기술과 ORM

| 기술 | 개발자가 작성하는 부분 | 도구가 맡는 부분 |
| --- | --- | --- |
| 순수 JDBC | 연결 획득, SQL, 바인딩, 실행, 결과 읽기, 자원 정리 | JDBC 드라이버를 통한 DB 통신 |
| JdbcTemplate | SQL, 값, 필요한 행 매핑 | 실행과 자원 정리, 예외 변환 |
| MyBatis | XML이나 `@Select`의 SQL과 필요한 매핑 설정 | 메서드와 SQL 연결, 결과 매핑 |
| Spring Data JDBC | 객체 매핑과 Repository 선언 | 기본 CRUD SQL 생성, 애그리게이트 단위 저장·조회 |
| Spring Data JPA + Hibernate | 엔티티·연관관계 매핑과 Repository 선언 | 기본 CRUD, 엔티티에 필요한 SQL 생성과 관리 중인 엔티티의 변경 감지 |

교재의 JdbcDaoSupport 예제는 DAO가 기반 클래스를 상속하고 `getJdbcTemplate()`으로 JdbcTemplate을 얻는 방식이다. MyBatis에서 SQL이 길거나 동적이면 XML로 모아 관리할 수 있고, 짧은 쿼리는 애너테이션으로 메서드와 함께 읽을 수 있다.

> [!question] MyBatis SQL을 XML로 옮기면 호출 코드도 바뀌나요?
> `personMapper.findById(7L)`은 그대로 호출할 수 있다. XML의 `namespace`에 Mapper 인터페이스의 전체 이름을 쓰고, `<select id="findById">`로 메서드를 연결한다. XML이 로드되도록 구성하고 기존 애너테이션의 SQL 정의는 제거한다.

ORM은 클래스와 테이블, 객체와 행, 필드와 컬럼을 대응시킨다. 주문과 주문 항목의 1:N 같은 연관관계도 매핑할 수 있다. JPA는 표준, Hibernate는 구현체, Spring Data JPA는 Repository 작성을 돕는 도구다.

```java
@Entity
public class User {
    @Id @GeneratedValue
    private Long id;
    private String name;
    private String email;
}

// UserRepository.java
public interface UserRepository extends JpaRepository<User, Long> {
    List<User> findByName(String name);
}
```

`User, Long`은 엔티티와 ID 타입이다. 기본 CRUD는 상속받고, `findByName("민수")`는 Spring Data JPA가 메서드 이름에서 `User.name`의 비교 조건을 만든다. Hibernate가 해당 조회를 SQL로 실행한다. JPA 엔티티에는 `jakarta.persistence.Entity`, JDBC 연결 제공 인터페이스에는 `javax.sql.DataSource`를 사용한다.

## DataSource, 빈 설정과 커넥션 풀

`DataSource`는 연결을 제공하고, `Connection`은 SQL을 실행하는 데 사용하는 연결이다. `JdbcTemplate`은 설정된 DataSource를 통해 연결을 얻는다. 여러 DAO가 JdbcTemplate 빈을 공유할 수 있다.

```java
@Bean
public JdbcTemplate jdbcTemplate(DataSource dataSource) {
    return new JdbcTemplate(dataSource);
}
```

Java Config는 `@Bean` 메서드로 빈을 만들고, XML은 `<bean>`과 `<property>`로 빈을 구성한다. `.properties`는 설정값을 담는 파일이라 두 방식 모두에서 사용할 수 있다. 교재는 성적 실습에 Java Config, Person 실습에 XML을 사용한다.

```properties
jdbc.url=jdbc:mysql://localhost:3306/my_emp
```

```xml
<context:property-placeholder location="classpath:db.properties" />
<bean id="dataSource" class="com.zaxxer.hikari.HikariDataSource"
      destroy-method="close">
    <property name="jdbcUrl" value="${jdbc.url}" />
</bean>
```

> [!question] XML의 `jdbcUrl`과 `${jdbc.url}`은 왜 다른가요?
> `name="jdbcUrl"`은 Hikari의 `setJdbcUrl(...)`에 값을 넣으라는 뜻이다. `value="${jdbc.url}"`은 설정 파일에서 `jdbc.url` 키로 주소를 찾으라는 뜻이다. DriverManagerDataSource는 `setUrl(...)`을 사용한다.

DriverManagerDataSource는 연결을 요청할 때마다 새로 만든다. HikariCP는 연결을 빌려주고 반환받아 재사용한다. 교재 예제는 최대 10개(`maximumPoolSize`), 유휴 목표 5개(`minimumIdle`), 연결 획득 대기 30초(`connectionTimeout`), 수명 기준 30분(`maxLifetime`)이다. 대기 시간은 SQL 실행 시간과 별개다.

## JdbcTemplate과 CRUD

JdbcTemplate이 연결 획득, 명령 준비, 실행과 자원 정리를 맡는다. 내가 전달한 매퍼 같은 콜백은 Spring이 필요한 시점에 호출한다.

```java
private final RowMapper<Person> personMapper = (rs, rowNum) -> {
    String name = rs.getString("name");
    String address = rs.getString("address");
    String phone = rs.getString("phone");
    return new Person(name, address, phone);
};

public List<Person> findByName(String name) {
    return jdbcTemplate.query(
        "SELECT name, address, phone FROM person WHERE name = ?",
        personMapper, name
    );
}
```

> [!question] 왜 매퍼가 두 번째이고 `?`에 넣을 값은 마지막인가요?
> 이 메서드의 선언이 SQL, 매퍼, 가변 인자 순서다. 자바의 가변 인자는 마지막에 온다. 실행할 때는 먼저 값 바인딩 → SQL 실행 → 행마다 매퍼 호출 순서다. 동명이인 두 행이 나오면 SQL은 한 번, 같은 매퍼는 두 번 호출된다. 리스트를 조립하는 쪽은 JdbcTemplate이다.

> [!question] `getString()`과 람다는 어떻게 읽나요?
> `getString("name")`은 현재 행의 컬럼 하나를 읽는다. 세 값을 읽으려면 세 번 호출한다. SQL이 `name AS person_name`을 반환하면 매퍼에서도 `person_name`으로 읽을 수 있다. 람다를 `(rs, rowNum) -> new Person(...)`처럼 표현식 하나로 쓰면 그 결과가 반환된다. 타입은 `RowMapper<Person>`의 `mapRow(ResultSet, int)` 선언에서 추론한다.

| 메서드 | 반환 또는 동작 |
| --- | --- |
| `query(sql, mapper, args...)` | 목록. 0행이면 빈 리스트 |
| `queryForObject(sql, mapper, args...)` | 한 행. 0행은 `EmptyResultDataAccessException`, 2행 이상은 `IncorrectResultSizeDataAccessException` |
| `queryForObject(sql, Long.class)` | 한 행의 단일 값. 조건 없는 `COUNT(*)`는 빈 테이블에서도 값 0인 한 행을 반환 |
| `update(sql, args...)` | INSERT·UPDATE·DELETE에서 영향받은 행 수 |
| `batchUpdate(sql, args)` | 여러 입력을 묶어 실행한 결과인 `int[]` |

관련 Spring 패키지는 `jdbc.core`(실행·매핑), `jdbc.datasource`(연결), `jdbc.object`(쿼리·프로시저의 객체 표현), `jdbc.support`(예외 변환·KeyHolder), `dao`(데이터 접근 예외), `transaction`(트랜잭션)이다.

## 조회 결과 콜백 · 집중 복습

| 콜백 | 호출 단위 | `rs.next()` 담당 | 반환하는 값 |
| --- | --- | --- | --- |
| `RowMapper<Student>` | 한 행 | JdbcTemplate 쪽 | 학생 한 명 |
| `ResultSetExtractor<List<Student>>` | 결과 전체 | 내가 작성한 콜백 | 완성된 학생 목록 |
| `RowCallbackHandler` | 한 행 | JdbcTemplate 쪽 | 반환값 없음 |

```java
ResultSetExtractor<List<Student>> extractor = rs -> {
    List<Student> students = new ArrayList<>();
    while (rs.next()) {
        Student student = new Student();
        student.setId(rs.getInt("id"));
        student.setName(rs.getString("name"));
        students.add(student);
    }
    return students;
};
List<Student> students = jdbcTemplate.query(sql, extractor);

RowCallbackHandler handler = rs -> {
    System.out.println(rs.getInt("id") + " - " + rs.getString("name"));
};
jdbcTemplate.query(sql, handler);
```

> [!question] Handler 코드에 반복문이 없는데 왜 두 번 출력되나요?
> `query()` 내부에서 Spring이 `while (rs.next())`로 이동하며 `handler.processRow(rs)`를 호출한다. 두 행이면 다음 행이 없다는 확인을 포함해 `rs.next()` 세 번, 핸들러 두 번이다. 람다는 `processRow()` 구현을 짧게 적은 형태다. 매퍼나 핸들러 안에서는 이미 위치한 현재 행의 값만 읽는다.

## 생성 키와 배치 저장 · 집중 복습

```java
KeyHolder keyHolder = new GeneratedKeyHolder();

int affectedRows = jdbcTemplate.update(con -> {
    PreparedStatement ps = con.prepareStatement(
        "INSERT INTO person (name) VALUES (?)",
        Statement.RETURN_GENERATED_KEYS
    );
    ps.setString(1, name);
    return ps;
}, keyHolder);

Number generatedId = keyHolder.getKey();
```

위 예제는 이름만 넣어 저장할 수 있고 ID가 자동 생성된다고 가정한다. 콜백은 SQL 실행 전에 명령을 준비한다. 한 행을 넣어 ID가 42로 만들어지면 `affectedRows`는 1, `generatedId`는 42다.

```java
int[] results = jdbcTemplate.batchUpdate(
    "INSERT INTO student (name, score) VALUES (?, ?)",
    new BatchPreparedStatementSetter() {
        @Override
        public void setValues(PreparedStatement ps, int i) throws SQLException {
            Student student = students.get(i);
            ps.setString(1, student.getName());
            ps.setInt(2, student.getScore());
        }

        @Override
        public int getBatchSize() {
            return students.size();
        }
    }
);
```

`(name, score)`는 저장할 DB 컬럼 목록이다. Spring이 입력마다 `setValues()`를 호출한다. 학생 리스트 인덱스 `i`는 0부터, SQL 자리 번호는 1부터 센다. 배치 반환값에는 JDBC 드라이버가 보고한 각 작업의 결과가 담긴다.

## 위치 기반과 이름 기반 바인딩 · 집중 복습

```java
jdbcTemplate.update(
    "INSERT INTO member (name, age) VALUES (?, ?)",
    "홍길동", 20
);

namedParameterJdbcTemplate.update(
    "INSERT INTO member (name, age) VALUES (:name, :age)",
    Map.of("age", 20, "name", "홍길동")
);

jdbcClient.sql("INSERT INTO member (name, age) VALUES (:name, :age)")
    .param("age", 20)
    .param("name", "홍길동")
    .update();
```

- `?`에는 넘겨준 값이 **순서대로** 연결된다.
- `:name`, `:age`에는 Map의 키나 `.param()`의 첫 번째 인자가 **이름으로** 연결된다. 이름에는 콜론을 뺀다. Map 항목이나 위 `.param()` 두 줄의 순서를 바꿔도 결과는 같다.
- SQL의 컬럼 목록과 `VALUES`는 **위치로** 대응한다. `VALUES (:age, :name)`으로 바꾸면 각 컬럼에 넣으려는 값이 뒤바뀐다.
- `namedParameterJdbcTemplate.query(sql, params, mapper)`는 Map을 매퍼보다 앞에 적는다. SQL 실행 전에 바인딩하고 결과가 나온 후 매퍼를 호출하는 실행 순서는 같다.

JdbcClient는 Spring 6.1부터 사용할 수 있다. `.sql(...).param(...).query(mapper).list()`처럼 메서드를 이어 쓴다. `.list()`는 목록, `.single()`은 정확히 한 건, `.optional()`은 최대 한 건을 기대한다. `.stream()`으로 받은 스트림은 사용 후 닫는다.

## 단건 조회와 Querydsl

| 결과 건수 | JdbcTemplate `queryForObject()` | Querydsl `fetchOne()` | Querydsl `fetchFirst()` |
| --- | --- | --- | --- |
| 0건 | 예외 | `null` | `null` |
| 1건 | 해당 결과 | 해당 결과 | 해당 결과 |
| 여러 건 | 예외 | `NonUniqueResultException` | 첫 번째 결과 |

ID처럼 유일해야 하는 조건에는 `fetchOne()`을 사용할 수 있다. 최근 주문 한 건을 가져올 때는 최신순으로 정렬한 뒤 `fetchFirst()`를 쓴다. 같은 시각의 주문이 있다면 ID로 순서를 확정한다.

```java
Order latestOrder = queryFactory.selectFrom(order)
    .where(order.memberId.eq(memberId))
    .orderBy(order.createdAt.desc(), order.id.desc())
    .fetchFirst();
```

## 데이터 접근 예외

JdbcTemplate은 JDBC의 `SQLException`을 Spring의 런타임 예외인 `DataAccessException` 계열로 변환한다. 기본 키·유니크 키 중복은 `DuplicateKeyException`, 제약 위반은 `DataIntegrityViolationException`, 잘못된 SQL은 `BadSqlGrammarException`, JDBC 연결 획득 실패는 `CannotGetJdbcConnectionException`으로 처리할 수 있다. `queryForObject()`의 0행 예외는 SQL 자체가 성공해도 발생한다.

`@Repository`는 데이터 접근 클래스라는 표시이며 스캔 범위 안에 있으면 빈 등록 대상이 된다. JdbcTemplate은 자체적으로 예외를 변환하며, 필요하면 `setExceptionTranslator(...)`로 변환기를 지정할 수 있다.

## 트랜잭션과 프록시

총점·평균·등급을 한 트랜잭션으로 묶으면 함께 커밋하거나 함께 롤백할 수 있다. ACID는 원자성(한 단위로 확정·취소), 일관성(데이터 규칙 유지), 격리성(동시 작업 사이의 가시성 제어), 지속성(커밋한 결과 보존)이다.

```java
@Configuration
@EnableTransactionManagement
public class AppConfig {
    @Bean
    public PlatformTransactionManager transactionManager(DataSource dataSource) {
        return new DataSourceTransactionManager(dataSource);
    }
}
```

`PlatformTransactionManager`는 공통 인터페이스다. `DataSourceTransactionManager`와 `JpaTransactionManager`는 모두 `AbstractPlatformTransactionManager`를 상속하는 구현체다. XML 설정에서는 관리자 빈과 `<tx:annotation-driven transaction-manager="transactionManager" />`를 구성할 수 있다.

Spring의 기본 프록시 방식에서 외부 호출이 빈의 프록시를 거치면, 프록시가 메서드 실행 앞뒤에서 트랜잭션 관리자에게 처리를 맡긴다. 서비스 클래스에 붙인 `@Transactional`은 기본값으로 적용되고, 메서드에 붙인 설정이 해당 메서드에서 우선한다.

| 옵션 | 동작 |
| --- | --- |
| `readOnly = true` | 조회 용도라는 힌트 |
| `rollbackFor = IOException.class` | 지정한 체크 예외도 롤백 대상으로 포함. 기본은 밖으로 전달된 `RuntimeException`과 `Error` |
| `propagation = REQUIRED` | 이미 트랜잭션이 있으면 참여하고, 없으면 새로 시작 |
| `isolation` | 동시 작업의 변경을 어디까지 볼지 결정 |
| `timeout` | 새로 시작한 트랜잭션의 제한 시간(초) |

### 추가 공부 필요 · 자기 호출과 트랜잭션 경계

`this.saveScore(...)`는 같은 객체 안의 직접 호출이다. 그 호출에 `saveScore()`의 별도 설정은 적용되지 않는다. 바깥 메서드가 이미 트랜잭션 안에 있다면 안쪽의 DB 작업은 그 기존 트랜잭션 안에서 실행될 수 있다. 생성자로 주입받은 다른 Spring 빈의 `scoreWriter.saveScore(...)`는 프록시를 통해 호출할 수 있다.

```java
// scoreWriter는 Spring이 주입한 별도 빈.
// ScoreWriter.saveScore()에는 @Transactional이 붙어 있다.
public void importScores() {
    scoreWriter.saveScore(7L, 90);
    scoreWriter.saveScore(12L, 85);
}
```

> [!question] 두 번째 저장에서 실패하면 첫 번째 저장도 취소되나요?
> 바깥에 트랜잭션이 없으면 각 `saveScore()`가 시작한 트랜잭션은 각 호출 끝에서 종료된다. 첫 저장의 커밋이 끝났다면 두 번째 실패 후에도 남는다. 외부에서 호출하는 `importScores()`에도 `@Transactional`을 붙이면 안쪽의 두 호출이 기본 `REQUIRED`로 참여한다. 두 번째 호출의 런타임 예외가 바깥으로 전달되면 첫 저장도 함께 롤백된다. 이 두 흐름은 코드를 따라가며 다시 복습한다.

클래스 기반 프록시는 `private`·`final` 메서드를 가로챌 수 없고 `final` 클래스를 상속할 수 없다. 직접 `new`로 만든 서비스는 Spring이 주입한 프록시를 거치지 않는다. 의존성 필드의 `private final`은 생성자 주입에 사용할 수 있다.

## 저장 프로시저와 SimpleJdbcCall

저장 프로시저는 이름을 붙여 DB에 저장한 작업이다. 다음 코드는 학생 번호와 국어 점수 두 개를 받는 프로시저로 단순화한 예다.

```java
jdbcTemplate.update("{call proc_insert_score(?, ?)}", 7, 90);

@Bean
public SimpleJdbcCall insertScoreWithOutCall(JdbcTemplate jdbcTemplate) {
    return new SimpleJdbcCall(jdbcTemplate)
        .withProcedureName("proc_insert_score_with_out");
}
```

`insertScoreWithOutCall`은 빈 이름이고, `proc_insert_score_with_out`은 DB에 등록된 프로시저 이름이다. 빈을 등록한 뒤 `execute(...)`를 호출하면 프로시저가 실행된다. IN은 DB에 전달하는 값이고, OUT은 프로시저에서 돌려주는 값이다. 예를 들어 저장 후 전체 인원수를 OUT으로 선언했다면 실행 결과 Map에서 그 이름으로 값을 읽을 수 있다. 교재의 SimpleJdbcCall 예제는 빈 등록까지 보여 준다.

## JdbcTemplate 의존성 주입

DAO가 JdbcTemplate을 생성자로 받고, JdbcTemplate은 DataSource를 생성자로 받을 수 있다. Spring이 관리하는 클래스의 생성자가 하나라면 `@Autowired`를 생략할 수 있다. 필드 주입에서는 `@Autowired`가 붙은 필드에 Spring이 값을 넣는다. 생성자 주입은 필요한 객체가 생성자에 드러나며 참조를 `final`로 선언할 수 있다.

```xml
<bean id="jdbcTemplate" class="org.springframework.jdbc.core.JdbcTemplate">
    <constructor-arg ref="dataSource" />
</bean>
```

> [!question] 이 XML에서 DataSource는 어느 생성자에 들어가나요?
> 이 태그를 담고 있는 빈은 JdbcTemplate이다. 따라서 `new JdbcTemplate(dataSource)`에 해당한다. DAO의 생성자는 이렇게 만들어진 JdbcTemplate을 받는다.

같은 타입의 빈이 여럿이면 `@Qualifier("scoreJdbcTemplate")`로 후보를 좁히고, `@Primary`로 기본 후보를 표시할 수 있다.

## MyBatis 설정, 세션과 Mapper

MyBatis는 개발자가 작성한 SQL에 자바 호출을 연결하고 값 바인딩과 결과 매핑을 맡는다. `mybatis-config.xml`은 DB 접속 환경과 매퍼 등록을 설정한다. `jdbc.properties`의 주소를 `${jdbc.url}`로 읽고, 교재의 독립 실행 예제는 `transactionManager type="JDBC"`와 `dataSource type="POOLED"`를 쓴다. `<mapper resource="..."/>`는 XML 경로, `<mapper class="..."/>`는 인터페이스 전체 이름으로 등록한다.

```java
try (SqlSession session = factory.openSession()) {
    GoodsMapper mapper = session.getMapper(GoodsMapper.class);
    List<GoodsVo> goods = mapper.listGoods();
}
```

`SqlSessionFactory`는 설정을 읽어 한 번 준비하고 재사용한다. 위 코드는 작업에 사용할 세션을 열고, Mapper를 얻은 뒤 `listGoods()`에서 조회 SQL을 실행한다. 세션을 직접 열어 기본 설정으로 쓰기 작업을 했다면 `session.commit()`으로 변경을 확정한다.

## MyBatis XML과 애너테이션

교재의 XML 예제는 `session.selectList("mybatis.goodsMapper.listgoods")`처럼 `namespace.id`로 호출한다. Mapper 인터페이스와 XML을 연결하려면 다음처럼 `namespace`를 인터페이스 전체 이름에, `id`를 메서드 이름에 맞춘다.

```java
List<GoodsVo> findByCode(@Param("code") String productCode);
int insertGoods(GoodsVo vo);
```

```xml
<mapper namespace="com.example.GoodsMapper">
    <select id="findByCode" resultType="com.example.GoodsVo">
        SELECT code, name, price, maker
        FROM goodsinfo
        WHERE code = #{code}
    </select>
    <insert id="insertGoods">
        INSERT INTO goodsinfo (code, name, price, maker)
        VALUES (#{code}, #{name}, #{price}, #{maker})
    </insert>
</mapper>
```

동일한 SQL을 인터페이스의 `@Select`, `@Insert`에 둘 수도 있다. `resultType`은 결과 한 행을 매핑할 타입이며, 컬럼과 속성이 대응하면 자동 매핑을 활용할 수 있다. 이름이 다르면 별칭이나 매핑 설정을 사용한다.

> [!question] `GoodsVo vo`에서 vo는 무엇인가요?
> GoodsVo는 상품 정보를 담는 클래스이고, vo는 메서드가 받은 상품 객체를 가리키는 매개변수 이름이다. `#{price}`는 그 객체의 price 속성을 읽는다. 단일 값 조회 예제에서는 `@Param("code")`에 지정한 이름이 XML의 `#{code}`와 연결된다.

`#{...}`는 JDBC의 `?`로 처리되어 값을 바인딩한다. 매퍼 SQL의 `${...}`는 문자열을 SQL에 직접 삽입한다. 일반 데이터 값은 `#{...}`를 사용하고, 동적으로 SQL 식별자를 고를 때는 미리 허용한 이름만 사용한다.

## MyBatis-Spring 연동과 기술 비교

`SqlSessionFactoryBean`에는 MyBatis 설정 경로와 Spring의 DataSource를 연결한다. `context:component-scan`은 Service 같은 컴포넌트를, `mybatis-spring:scan`은 Mapper 인터페이스에 대응하는 프록시를 등록한다. Service는 이 Mapper를 생성자로 받아 호출한다. Mapper 전용 패키지나 `@Mapper` 필터로 스캔을 좁히면 서비스 인터페이스가 Mapper 후보로 잡히는 일을 피할 수 있다. 트랜잭션 관리자와 MyBatis가 같은 DataSource를 쓰도록 구성하면 Mapper 작업이 Spring 트랜잭션에 참여한다.

| 비교 | JdbcTemplate | MyBatis |
| --- | --- | --- |
| SQL 위치 | 보통 DAO의 자바 코드 | Mapper XML이나 인터페이스의 애너테이션 |
| 파라미터 | `?`와 전달 순서 | `#{...}`와 파라미터 이름 또는 객체 속성 |
| 결과 처리 | RowMapper에 행 변환 방법을 지정 | 컬럼과 속성을 매핑 |
| 동적 SQL | 자바에서 SQL 조각과 바인딩 값을 구성 | XML의 `<if>`, `<where>`, `<foreach>` 활용 |

`RowMapper`는 조회된 한 행을 객체로 바꾼다. MyBatis의 Mapper는 호출할 자바 메서드를 SQL에 연결한다. SQL을 직접 관리하면서 조건이 많이 달라지는 조회라면 MyBatis XML에서 SQL 구조와 조건을 함께 읽을 수 있다.
